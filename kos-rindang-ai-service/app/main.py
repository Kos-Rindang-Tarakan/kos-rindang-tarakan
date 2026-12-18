import os
import time
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException

from app.intent_router import IntentRouter
from app.occupancy_forecaster import OccupancyForecaster
from app.rag_engine import (
    ADMIN_GRACEFUL_FALLBACK_MSG,
    ADMIN_SYSTEM_PROMPT,
    HybridRAGEngine,
)
from app.schemas import (
    AdminWhatsAppChatRequest,
    AdminWhatsAppChatResponse,
    ChatRequest,
    ChatResponse,
    ForecastRequest,
    ForecastResponse,
    HealthResponse,
    RecommendationRequest,
    RecommendationResponse,
    SentimentRequest,
    SentimentResponse,
    TicketPayload,
)
from app.room_recommender import RoomRecommender
from app.sentiment_analyzer import SentimentAnalyzer

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent

intent_router: IntentRouter | None = None
rag_engine: HybridRAGEngine | None = None
admin_rag_engine: HybridRAGEngine | None = None
sentiment_analyzer: SentimentAnalyzer | None = None
room_recommender: RoomRecommender | None = None
occupancy_forecaster: OccupancyForecaster | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global intent_router, rag_engine, admin_rag_engine, sentiment_analyzer, room_recommender, occupancy_forecaster
    intent_model = os.getenv("INTENT_MODEL", "indobert")
    model_dir = os.getenv("INTENT_MODEL_DIR") or None
    kb_path = os.getenv(
        "KB_JSON_PATH", str(BASE_DIR / "data" / "kb_kos_rindang_rag.json")
    )
    chroma_dir = os.getenv("CHROMA_PERSIST_DIR", str(BASE_DIR / "chroma_db"))

    print(f"[Startup] Memuat IntentRouter (model={intent_model})...")
    intent_router = IntentRouter(model_dir=model_dir, model=intent_model)

    print(f"[Startup] Memuat HybridRAGEngine (KB={kb_path})...")
    rag_engine = HybridRAGEngine(kb_json_path=kb_path, chroma_persist_dir=chroma_dir)
    print(f"[Startup] Siap! Jumlah dokumen ChromaDB: {rag_engine.collection.count()}")

    admin_kb_path = os.getenv(
        "ADMIN_KB_JSON_PATH", str(BASE_DIR / "data" / "kb_kos_rindang_admin_rag.json")
    )
    print(f"[Startup] Memuat Admin HybridRAGEngine (KB={admin_kb_path})...")
    admin_rag_engine = HybridRAGEngine(
        kb_json_path=admin_kb_path,
        chroma_persist_dir=chroma_dir,
        collection_name="kos_rindang_admin_kb_v1",
        embed_fn=rag_engine.embed_fn,
        system_prompt=ADMIN_SYSTEM_PROMPT,
        graceful_fallback_msg=ADMIN_GRACEFUL_FALLBACK_MSG,
        primary_max_input_tokens=20000,
        # agnes-2.5-flash counts hidden reasoning tokens (~500) against max_tokens.
        primary_max_output_tokens=1500,
        fallback_max_output_tokens=1500,
    )
    print(
        f"[Startup] Siap! Jumlah dokumen ChromaDB Admin: {admin_rag_engine.collection.count()}"
    )

    sent_model = os.getenv("SENTIMENT_MODEL", "linearsvc")
    sent_dir = os.getenv("SENTIMENT_MODEL_DIR") or None
    try:
        print(f"[Startup] Memuat SentimentAnalyzer (model={sent_model})...")
        sentiment_analyzer = SentimentAnalyzer(model_dir=sent_dir, model=sent_model)
        print("[Startup] SentimentAnalyzer siap!")
    except FileNotFoundError as e:
        sentiment_analyzer = None
        print(f"[Startup][WARNING] {e} Endpoint /api/v1/ai/chat tetap aktif.")

    try:
        print("[Startup] Memuat RoomRecommender...")
        room_recommender = RoomRecommender()
        print("[Startup] RoomRecommender siap!")
    except (OSError, ValueError) as e:
        room_recommender = None
        print(f"[Startup][WARNING] {e} Endpoint /api/v1/ai/recommend dinonaktifkan.")

    try:
        print("[Startup] Memuat OccupancyForecaster...")
        occupancy_forecaster = OccupancyForecaster()
        print("[Startup] OccupancyForecaster siap!")
    except (OSError, ValueError, KeyError) as e:
        occupancy_forecaster = None
        print(f"[Startup][WARNING] {e} Endpoint /api/v1/ai/forecast dinonaktifkan.")
    yield


app = FastAPI(
    title="Kos Rindang Tarakan — Gen AI Service",
    description=(
        "REST API Layanan Gen AI (Tim A26-CS003) mencakup Intent Router 4 Kelas (IndoBERT), "
        "Hybrid RAG (ChromaDB), Dual-LLM Auto-Fallback (Agnes AI API -> Agnes-SeaLLM-8B Instabox), "
        "serta Analisis Sentimen Ulasan Pasca-Sewa khusus Dasbor Admin PMS & Streamlit DS."
    ),
    version="1.1.0",
    lifespan=lifespan,
)


@app.get("/api/v1/ai/health", response_model=HealthResponse, tags=["System"])
def health_check():
    if intent_router is None or rag_engine is None:
        raise HTTPException(status_code=503, detail="Service belum siap.")
    return HealthResponse(
        status="ok",
        intent_model=intent_router.model_name,
        chroma_collection=rag_engine.collection_name,
        chroma_doc_count=rag_engine.collection.count(),
        primary_llm_configured=bool(rag_engine.agnes_api_key),
        fallback_llm_url=rag_engine.instabox_base_url,
        sentiment_model=sentiment_analyzer.model_name if sentiment_analyzer else None,
        sentiment_ready=sentiment_analyzer is not None,
        recommender_ready=room_recommender is not None,
        forecaster_ready=occupancy_forecaster is not None,
    )


@app.post("/api/v1/ai/kb/ingest", tags=["Knowledge Base"])
def reingest_kb():
    if rag_engine is None or admin_rag_engine is None:
        raise HTTPException(status_code=503, detail="RAG Engine belum siap.")
    return {
        "status": "success",
        "ingested_documents": rag_engine.ingest_kb(),
        "ingested_admin_documents": admin_rag_engine.ingest_kb(),
    }


@app.post(
    "/api/v1/ai/chat", response_model=ChatResponse, tags=["Chatbot & Intent Router"]
)
async def chat_endpoint(req: ChatRequest):
    if intent_router is None or rag_engine is None:
        raise HTTPException(
            status_code=503,
            detail="Model AI sedang dimuat ulang, coba beberapa saat lagi.",
        )

    t0 = time.perf_counter()
    routed = intent_router.predict(req.message)
    intent = routed["intent"]
    confidence = routed["confidence"]
    action = routed["action"]

    # 1. Tolak sopan pertanyaan di luar konteks (hemat kuota API & latency)
    if action == "reject_ooc":
        return ChatResponse(
            session_id=req.session_id,
            channel=req.channel,
            intent=intent,
            confidence=confidence,
            action="reject_ooc",
            reply=routed["canned_reply"],
            llm_provider="rule_guardrail",
            retrieved_doc_ids=[],
            escalate_to_admin=False,
            latency_ms=round((time.perf_counter() - t0) * 1000, 2),
        )

    # 2. Eskalasi keluhan fasilitas menjadi tiket prioritas di Panel Admin PMS (via Express.js)
    if action == "escalate_ticket":
        return ChatResponse(
            session_id=req.session_id,
            channel=req.channel,
            intent=intent,
            confidence=confidence,
            action="escalate_ticket",
            reply=routed["canned_reply"],
            llm_provider="rule_guardrail",
            retrieved_doc_ids=[],
            escalate_to_admin=True,
            ticket_payload=TicketPayload(
                priority="HIGH",
                category="keluhan_fasilitas",
                room_number=req.user_room_number,
                summary=req.message,
            ),
            latency_ms=round((time.perf_counter() - t0) * 1000, 2),
        )

    # 3. Intent tanya_info_kamar / simulasi_dan_pemesanan -> Hybrid RAG + Dual-LLM
    reply, provider, doc_ids = await rag_engine.generate_answer(
        question=req.message,
        room_stock_snapshot=req.room_stock_snapshot,
    )
    return ChatResponse(
        session_id=req.session_id,
        channel=req.channel,
        intent=intent,
        confidence=confidence,
        action="rag_reply",
        reply=reply,
        llm_provider=provider,
        retrieved_doc_ids=doc_ids,
        escalate_to_admin=False,
        latency_ms=round((time.perf_counter() - t0) * 1000, 2),
    )


@app.post(
    "/api/v1/ai/chat/whatsapp",
    response_model=AdminWhatsAppChatResponse,
    tags=["Admin WhatsApp Assistant"],
)
async def admin_whatsapp_chat_endpoint(req: AdminWhatsAppChatRequest):
    # Hanya untuk nomor WhatsApp Admin; verifikasi nomor dilakukan oleh Backend Express.
    if admin_rag_engine is None:
        raise HTTPException(
            status_code=503,
            detail="Asisten Admin sedang dimuat ulang, coba beberapa saat lagi.",
        )

    t0 = time.perf_counter()
    reply, provider, doc_ids = await admin_rag_engine.generate_answer(
        question=req.message,
        information=req.information or "",
    )
    return AdminWhatsAppChatResponse(
        reply=reply,
        llm_provider=provider,
        retrieved_doc_ids=doc_ids,
        latency_ms=round((time.perf_counter() - t0) * 1000, 2),
    )


@app.post(
    "/api/v1/ai/recommend",
    response_model=RecommendationResponse,
    tags=["Room Recommendation (Prototype)"],
)
def recommend_endpoint(req: RecommendationRequest):
    if room_recommender is None:
        raise HTTPException(
            status_code=503,
            detail="Model rekomendasi belum dimuat. Tempatkan model di models/recommendation_logreg_best/.",
        )
    t0 = time.perf_counter()
    res = room_recommender.predict(req.model_dump())
    return RecommendationResponse(
        **res, latency_ms=round((time.perf_counter() - t0) * 1000, 2)
    )


@app.post(
    "/api/v1/ai/forecast",
    response_model=ForecastResponse,
    tags=["Occupancy Forecast (Prototype)"],
)
def forecast_endpoint(req: ForecastRequest):
    if occupancy_forecaster is None:
        raise HTTPException(
            status_code=503,
            detail="Model forecasting belum dimuat. Tempatkan model di models/forecast_holtwinters_best/.",
        )
    t0 = time.perf_counter()
    try:
        res = occupancy_forecaster.predict(req.months_ahead, req.date)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    return ForecastResponse(
        **res, latency_ms=round((time.perf_counter() - t0) * 1000, 2)
    )


@app.post(
    "/api/v1/ai/sentiment",
    response_model=SentimentResponse,
    tags=["Sentiment Analysis (Admin Only)"],
)
def sentiment_endpoint(req: SentimentRequest):
    if sentiment_analyzer is None:
        raise HTTPException(
            status_code=503,
            detail="Model sentimen belum dimuat. Jalankan training sentimen dan tempatkan model di folder models/.",
        )

    # Hanya ulasan dari pemesanan yang sudah Selesai / Completed yang diproses
    if req.booking_status and req.booking_status.strip().lower() not in (
        "completed",
        "selesai",
    ):
        raise HTTPException(
            status_code=400,
            detail="Ulasan hanya dapat diproses untuk pemesanan berstatus Selesai (Completed).",
        )

    t0 = time.perf_counter()
    res = sentiment_analyzer.predict(req.review_text)
    return SentimentResponse(
        booking_id=req.booking_id,
        room_type=req.room_type,
        sentiment=res["sentiment"],
        label_id=res["label_id"],
        confidence=res["confidence"],
        scores=res["scores"],
        model=sentiment_analyzer.model_name,
        latency_ms=round((time.perf_counter() - t0) * 1000, 2),
    )
