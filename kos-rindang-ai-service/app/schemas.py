import datetime as dt
import re
from typing import Dict, List, Literal, Optional

from pydantic import BaseModel, Field, field_validator

LLMProvider = Literal[
    "agnes_ai_api", "instabox_local_llm", "rule_guardrail", "cache", "graceful_fallback"
]


class ChatRequest(BaseModel):
    message: str = Field(
        ...,
        min_length=1,
        max_length=1000,
        description="Pesan masuk dari calon penghuni/penghuni (widget web atau WhatsApp).",
        examples=[
            "Min, harga kamar Deluxe per bulan berapa dan apakah sudah ada WiFi?"
        ],
    )
    session_id: Optional[str] = Field(
        default=None,
        description="ID sesi percakapan dari Express.js/PostgreSQL untuk pencatatan riwayat chat.",
        examples=["sess_web_001"],
    )
    channel: Literal["web", "whatsapp"] = Field(
        default="web",
        description="Asal kanal pesan.",
    )
    room_stock_snapshot: Optional[Dict[str, int]] = Field(
        default=None,
        description="Opsional: stok kamar kosong real-time dari PostgreSQL Express.js agar jawaban selalu akurat.",
        examples=[{"Ekonomi": 2, "Deluxe": 2, "Exclusive": 2}],
    )
    user_room_number: Optional[str] = Field(
        default=None,
        description="Opsional: nomor kamar penghuni aktif (jika sudah login) untuk tiket keluhan.",
        examples=["D10"],
    )

    @field_validator("message")
    @classmethod
    def validate_non_empty_or_symbol_only(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned or not re.search(r"[a-zA-Z0-9]", cleaned):
            raise ValueError(
                "Pesan tidak boleh kosong atau hanya berisi simbol/tanda baca."
            )
        return cleaned


class TicketPayload(BaseModel):
    priority: Literal["HIGH", "MEDIUM"] = "HIGH"
    category: str = "keluhan_fasilitas"
    room_number: Optional[str] = None
    summary: str


class ChatResponse(BaseModel):
    session_id: Optional[str]
    channel: Literal["web", "whatsapp"]
    intent: str
    confidence: float
    action: Literal["rag_reply", "escalate_ticket", "reject_ooc"]
    reply: str
    llm_provider: LLMProvider
    retrieved_doc_ids: List[str] = []
    escalate_to_admin: bool = False
    ticket_payload: Optional[TicketPayload] = None
    latency_ms: float


class AdminWhatsAppChatRequest(BaseModel):
    message: str = Field(
        ...,
        min_length=1,
        max_length=1000,
        description="Pesan WhatsApp dari nomor Admin Kos Rindang (diverifikasi oleh Backend Express).",
        examples=["Stok kamar yang kosong ada berapa?"],
    )
    information: Optional[str] = Field(
        default=None,
        max_length=8000,
        description="Opsional: data real-time bebas format (teks/JSON string) dari Backend Express, mis. ringkasan KPI, daftar booking, atau stok kamar.",
        examples=[
            '{"total_rooms": 46, "available_rooms": 5, "pending_bookings_count": 2, "open_tickets_count": 1}'
        ],
    )

    @field_validator("message")
    @classmethod
    def validate_non_empty_or_symbol_only(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned or not re.search(r"[a-zA-Z0-9]", cleaned):
            raise ValueError(
                "Pesan tidak boleh kosong atau hanya berisi simbol/tanda baca."
            )
        return cleaned


class AdminWhatsAppChatResponse(BaseModel):
    reply: str
    llm_provider: LLMProvider
    retrieved_doc_ids: List[str] = []
    latency_ms: float


OccupationCategory = Literal[
    "Mahasiswa", "Pekerja kantoran", "Pekerja lapangan/ritel", "Wirausaha/Freelance"
]
Gender = Literal["Laki-laki", "Perempuan"]
MainReason = Literal[
    "Fasilitas",
    "Harga",
    "Keamanan",
    "Kebersihan/lingkungan",
    "Lokasi dekat tempat kerja",
]
ExtraFacility = Literal[
    "Air panas",
    "Dapur bersama",
    "Mesin cuci/laundry",
    "Parkir lebih luas",
    "Ruang kerja bersama",
    "Tidak ada",
    "WiFi lebih cepat",
]


class RecommendationRequest(BaseModel):
    occupation_category: OccupationCategory = Field(
        ...,
        description="Kategori pekerjaan calon penghuni.",
        examples=["Pekerja kantoran"],
    )
    gender: Gender = Field(..., examples=["Perempuan"])
    main_reason: MainReason = Field(
        ...,
        description="Alasan utama memilih kos.",
        examples=["Lokasi dekat tempat kerja"],
    )
    desired_extra_facility: ExtraFacility = Field(
        ...,
        description="Fasilitas tambahan yang paling diinginkan.",
        examples=["WiFi lebih cepat"],
    )
    age: int = Field(
        ...,
        ge=15,
        le=80,
        description="Usia (tahun). Rentang data latih 21-40.",
        examples=[29],
    )
    distance_to_work_km: float = Field(
        ...,
        ge=0,
        le=100,
        description="Jarak ke tempat kerja/kampus (km). Rentang data latih 0,9-9,0.",
        examples=[2.0],
    )


class RecommendationResponse(BaseModel):
    recommended_type: Literal["Exclusive", "Standar"]
    room_types: List[str]
    probabilities: Dict[str, float]
    warnings: List[str] = []
    latency_ms: float


class SentimentRequest(BaseModel):
    review_text: str = Field(
        ...,
        min_length=3,
        max_length=1500,
        description="Teks ulasan pasca-sewa berbahasa Indonesia dari penghuni yang masa sewanya telah Selesai (Completed).",
        examples=[
            "Kamar Deluxe bersih, AC dingin, WiFi lancar buat kerja, dan admin ramah."
        ],
    )
    booking_id: Optional[str] = Field(
        default=None,
        description="ID pemesanan dari PostgreSQL untuk pelacakan analitik Admin.",
        examples=["BK_2026_001"],
    )
    booking_status: Optional[str] = Field(
        default="Completed",
        description="Status pesanan dari Backend Express; hanya pesanan berstatus 'Completed'/'Selesai' yang diterima.",
        examples=["Completed"],
    )
    room_type: Optional[Literal["Ekonomi", "Deluxe", "Exclusive"]] = Field(
        default=None,
        description="Tipe kamar yang diulas untuk segmentasi di Dasbor Admin & Streamlit DS.",
    )

    @field_validator("review_text")
    @classmethod
    def validate_review_text(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned or not re.search(r"[a-zA-Z0-9]", cleaned):
            raise ValueError(
                "Ulasan tidak boleh kosong atau hanya berisi simbol/tanda baca."
            )
        return cleaned


class SentimentResponse(BaseModel):
    booking_id: Optional[str]
    room_type: Optional[str]
    sentiment: Literal["Positif", "Negatif"]
    label_id: int
    confidence: float
    scores: Dict[str, float]
    model: str
    latency_ms: float


class HistoricalOccupancy(BaseModel):
    month: str
    occupancy_rate: float


class ForecastOccupancy(BaseModel):
    month: str
    predicted_occupancy_rate: float
    lower_bound: float
    upper_bound: float


class ForecastRequest(BaseModel):
    months_ahead: int = Field(
        ...,
        ge=1,
        le=6,
        description="Jumlah bulan yang diramal, dihitung mulai bulan setelah `date`.",
        examples=[3],
    )
    date: dt.date = Field(
        ...,
        description="Tanggal acuan (YYYY-MM-DD). Hanya bulannya yang dipakai.",
        examples=["2026-11-01"],
    )


class ForecastResponse(BaseModel):
    total_rooms: int
    historical: List[HistoricalOccupancy]
    forecast: List[ForecastOccupancy]
    warnings: List[str] = []
    latency_ms: float


class HealthResponse(BaseModel):
    status: str
    intent_model: str
    chroma_collection: str
    chroma_doc_count: int
    primary_llm_configured: bool
    fallback_llm_url: str
    sentiment_model: Optional[str] = None
    sentiment_ready: bool = False
    recommender_ready: bool = False
    forecaster_ready: bool = False
