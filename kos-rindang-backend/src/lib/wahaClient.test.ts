import { describe, expect, test } from "bun:test";

import type { AxiosAdapter, AxiosRequestConfig, AxiosResponse } from "axios";

import { createWahaClient } from "@/lib/wahaClient";

describe("createWahaClient.sendText", () => {
  test("posts session, chatId and text to /api/sendText with the API key", async () => {
    let seen: AxiosRequestConfig | undefined;
    const adapter: AxiosAdapter = async (config) => {
      seen = config;
      return { data: {}, status: 200, statusText: "OK", headers: {}, config } as AxiosResponse;
    };

    const client = createWahaClient("http://waha.test/", "secret-key", adapter);
    await client.sendText("6281234567890@s.whatsapp.net", "halo admin");

    expect(seen?.baseURL).toBe("http://waha.test");
    expect(seen?.url).toBe("/api/sendText");
    expect(seen?.headers?.["X-Api-Key"]).toBe("secret-key");
    expect(JSON.parse(String(seen?.data))).toEqual({
      session: "admin-kos-rindang-session",
      chatId: "6281234567890@s.whatsapp.net",
      text: "halo admin"
    });
  });

  test("propagates transport failures", async () => {
    const failingAdapter: AxiosAdapter = async () => {
      throw new Error("connect ECONNREFUSED");
    };
    const client = createWahaClient("http://waha.test", "secret-key", failingAdapter);

    expect(client.sendText("628@s.whatsapp.net", "x")).rejects.toThrow("ECONNREFUSED");
  });
});

describe("createWahaClient presence helpers", () => {
  test("sendSeen posts messageIds for the chat", async () => {
    let seen: AxiosRequestConfig | undefined;
    const adapter: AxiosAdapter = async (config) => {
      seen = config;
      return { data: {}, status: 200, statusText: "OK", headers: {}, config } as AxiosResponse;
    };

    const client = createWahaClient("http://waha.test", "secret-key", adapter);
    await client.sendSeen("628@s.whatsapp.net", "msg-1");

    expect(seen?.url).toBe("/api/sendSeen");
    expect(JSON.parse(String(seen?.data))).toEqual({
      session: "admin-kos-rindang-session",
      chatId: "628@s.whatsapp.net",
      messageIds: ["msg-1"]
    });
  });
});

describe("createWahaClient session lifecycle", () => {
  test("createSession registers the webhook with HMAC and retries", async () => {
    let seen: AxiosRequestConfig | undefined;
    const adapter: AxiosAdapter = async (config) => {
      seen = config;
      return { data: {}, status: 201, statusText: "Created", headers: {}, config } as AxiosResponse;
    };

    const client = createWahaClient("http://waha.test", "secret-key", adapter);
    await client.createSession("http://backend:3001/api/v1/webhook/whatsapp");

    expect(seen?.url).toBe("/api/sessions/");
    expect(JSON.parse(String(seen?.data))).toEqual({
      name: "admin-kos-rindang-session",
      config: {
        webhooks: [
          {
            url: "http://backend:3001/api/v1/webhook/whatsapp",
            events: ["message"],
            hmac: { key: "secret-key" },
            retries: { policy: "exponential", delaySeconds: 2, attempts: 4 }
          }
        ]
      }
    });
  });

  test("getQrCode returns the base64 value", async () => {
    const client = createWahaClient("http://waha.test", "secret-key", async (config) => {
      expect(config.url).toBe("/api/admin-kos-rindang-session/auth/qr");
      expect(config.params).toEqual({ format: "image" });

      // Headers must have Accept: "application/json", otherwise WAHA will spit out binary image
      expect(config.headers.Accept).toEqual("application/json");
      return {
        data: { mimetype: "image/png", data: "AAA" },
        status: 200,
        statusText: "OK",
        headers: {},
        config
      } as AxiosResponse;
    });

    expect(client.getQrCode()).resolves.toBe("data:image/png;base64,AAA");
  });

  test("getSessionStatus maps WAHA 404 to NOT_CREATED", async () => {
    const client = createWahaClient("http://waha.test", "secret-key", async () => {
      throw Object.assign(new Error("not found"), { response: { status: 404 } });
    });

    expect(client.getSessionStatus()).resolves.toEqual({
      name: "admin-kos-rindang-session",
      status: "NOT_CREATED"
    });
  });
});
