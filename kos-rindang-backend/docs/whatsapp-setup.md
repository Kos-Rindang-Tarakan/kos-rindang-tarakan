# WhatsApp Admin Bot Setup (WAHA)

The backend ships a WhatsApp assistant for the **admin only**: the admin messages the bot number, the backend verifies the sender, attaches a realtime KPI snapshot (stock per type, pending bookings, open tickets), asks the AI service (`POST /api/v1/ai/chat/whatsapp`), and replies in WhatsApp via WAHA. Clients never interact with this number — client complaints still flow through the web widget → tickets.

Gateway: **WAHA** (`devlikeapro/waha:noweb-2026.11.1`, NOWEB engine — no browser, LOW footprint), running as the `waha` compose service. Sessions/auth state persists in **PostgreSQL** (same cluster as the app DB; WAHA creates its own namespace databases). Media stays container-local (text-only bot in v1).

## Environment matrix

| Concern                       | Local dev (`docker-compose.yaml`)                                          | Production (`docker-compose.prod.yaml`)           |
| ----------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------- |
| Dashboard (`:3000/dashboard`) | **On** — set `WAHA_DASHBOARD_ENABLED=true` (+ username/password) in `.env` | **Off** (default; unset)                          |
| Swagger UI                    | **Always off** (`WHATSAPP_SWAGGER_ENABLED=false` hardcoded)                | Always off                                        |
| Dashboard credentials         | `WAHA_DASHBOARD_USERNAME/PASSWORD` in `.env`                               | unset (unused while disabled)                     |
| Ports                         | `127.0.0.1:3000` published                                                 | **none published** (backend uses compose network) |
| Pairing path                  | Dashboard QR scan                                                          | Admin panel endpoints (below)                     |

Log format follows the same split: `PRETTY` locally, `JSON` in production (`WAHA_LOG_FORMAT`, defaults via compose interpolation). QR codes are never printed to logs (`WAHA_PRINT_QR=false`).

## Pairing

### Option A — admin panel (recommended, works with dashboard off)

Requires a backend session (`requireAdmin`):

1. `POST /api/v1/admin/whatsapp/session` — creates the WAHA session if missing (webhook pre-registered: `http://backend:3001/api/v1/webhook/whatsapp`, `message` events, HMAC keyed with `WAHA_API_KEY`) and starts it.
2. `GET /api/v1/admin/whatsapp/qr` — returns the _current_ QR as a data URI. WhatsApp QRs rotate every ~20s, so the panel polls this every ~15s (or on a refresh button) while `status` is `SCAN_QR_CODE`; once paired it returns `{status: "WORKING", qr: null}`.
3. Scan with the **admin phone** (WhatsApp → Linked Devices → Link a device). The admin number should be a dedicated number you're willing to lose — unofficial WhatsApp clients carry ban risk.

### Option B — dashboard (local dev convenience)

With `WAHA_DASHBOARD_ENABLED=true` locally: open `http://127.0.0.1:3000/dashboard`, create/start session `admin-kos-rindang-session` with the same webhook config, scan the QR it shows. The backend pairing endpoints work identically afterward.

### Ops fallback (curl)

```bash
curl -X POST http://127.0.0.1:3000/api/sessions/ -H "X-Api-Key: $WAHA_API_KEY" \
  -d '{"name":"admin-kos-rindang-session","config":{"webhooks":[{
        "url":"http://host.docker.internal:3001/api/v1/webhook/whatsapp",
        "events":["message"],
        "hmac":{"key":"'"$WAHA_API_KEY"'"},
        "retries":{"policy":"exponential","delaySeconds":2,"attempts":4}}]}}'
curl -X POST http://127.0.0.1:3000/api/sessions/admin-kos-rindang-session/start -H "X-Api-Key: $WAHA_API_KEY"
curl -s http://127.0.0.1:3000/api/admin-kos-rindang-session/auth/qr?format=image -H "X-Api-Key: $WAHA_API_KEY"
```

In production (backend containerized) the webhook URL inside the session config must be `http://backend:3001/api/v1/webhook/whatsapp` instead of the `host.docker.internal` form.

## How messages flow

1. Admin sends a WhatsApp message → WAHA fires the `message` webhook (HMAC-SHA512 signed raw body).
2. Backend verifies the signature, acks `200 {received:true}` immediately, then processes in the background (WAHA never blocks on the AI's multi-second reply; its retries can't duplicate processing because of the fast ack).
3. Sender allowlist: only `ADMIN_WHATSAPP_NUMBER` is answered (NOWEB senders often arrive as `@lid` — the backend also checks `_data.key.remoteJidAlt/remoteJid` candidates). Group chats and own messages (`fromMe`) are ignored.
4. The message is persisted (chat history tables, pseudo-session `wa-admin-<number>`), a KPI snapshot is attached as `information`, and the AI answers.
5. Reply path follows WAHA's anti-blocking sequence: mark seen → typing indicator + short size-scaled delay → send. All presence calls are best-effort.

## Troubleshooting

| Symptom                          | Fix                                                                                                                                                                                                    |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Panel shows `FAILED`             | Ops: restart the session (`POST /api/sessions/{name}/restart` with the API key); if it persists, logout + start again (re-pair).                                                                       |
| Webhook returns `401`            | HMAC key mismatch — the session's webhook `hmac.key` must equal `WAHA_API_KEY` in the backend `.env`.                                                                                                  |
| QR keeps expiring                | Normal rotation (~20s): refetch `GET /admin/whatsapp/qr` and scan the fresh code promptly.                                                                                                             |
| Bot silent, webhook `200`        | Sender isn't allowlisted (check the normalized number vs `ADMIN_WHATSAPP_NUMBER`), or a group/`fromMe` message (ignored by design). Check backend logs for `WhatsApp admin message processing failed`. |
| AI answers without fresh numbers | The snapshot is built per message — if stock looks stale, check `GET /admin/analytics/kpi` agrees; the backend logs the AI call outcome.                                                               |
| Session lost after host move     | Sessions live in Postgres, so this only happens if you restored an old DB snapshot — re-pair via Option A.                                                                                             |
