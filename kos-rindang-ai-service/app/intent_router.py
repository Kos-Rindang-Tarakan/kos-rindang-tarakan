from pathlib import Path

import joblib
import numpy as np
import torch
from transformers import AutoModelForSequenceClassification, AutoTokenizer

from app.preprocessing import preprocess_text

LABELS = [
    "tanya_info_kamar",
    "simulasi_dan_pemesanan",
    "keluhan_fasilitas",
    "lainnya_out_of_context",
]

ACTION_MAP = {
    "tanya_info_kamar": "rag_reply",
    "simulasi_dan_pemesanan": "rag_reply",
    "keluhan_fasilitas": "escalate_ticket",
    "lainnya_out_of_context": "reject_ooc",
}

OOC_POLITE_REPLY = (
    "Maaf, saya adalah asisten virtual khusus Kos Rindang Tarakan sehingga hanya "
    "dapat membantu pertanyaan seputar informasi kamar, fasilitas, simulasi biaya, "
    "pemesanan, dan keluhan fasilitas kos. Ada informasi kos yang bisa saya bantu?"
)

TICKET_ESCALATION_REPLY = (
    "Terima kasih atas laporannya. Keluhan fasilitas Anda telah kami catat sebagai "
    "tiket prioritas untuk segera ditindaklanjuti oleh Admin Kos Rindang Tarakan. "
    "Mohon pastikan nomor kamar dan detail kendala sudah tercantum ya."
)


class IntentRouter:
    def __init__(
        self,
        model_dir: str | Path | None = None,
        model: str = "indobert",
        confidence_threshold: float = 0.75,
    ):
        root = Path(__file__).resolve().parent.parent
        self.model_name = model
        self.confidence_threshold = confidence_threshold

        if model == "indobert":
            path = (
                str(model_dir) if model_dir else "mcqeems/kos-rindang-indobert-intent"
            )
            self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
            self.tokenizer = AutoTokenizer.from_pretrained(path)
            self.model = AutoModelForSequenceClassification.from_pretrained(path).to(
                self.device
            )
            self.model.eval()
        elif model == "linearsvc":
            path = (
                Path(model_dir)
                if model_dir
                else root
                / "models"
                / "intent_tfidf_linearsvc_best"
                / "intent_tfidf_linearsvc.joblib"
            )
            self.model = joblib.load(path)
        else:
            raise ValueError("INTENT_MODEL harus 'indobert' atau 'linearsvc'")

    def predict(self, text: str) -> dict:
        clean = preprocess_text(text)
        if not clean:
            return {
                "intent": "lainnya_out_of_context",
                "confidence": 1.0,
                "action": "invalid_input",
                "canned_reply": "Pesan tidak boleh kosong. Silakan tuliskan pertanyaan Anda mengenai Kos Rindang Tarakan.",
            }

        if self.model_name == "indobert":
            enc = self.tokenizer(
                clean, truncation=True, padding=True, max_length=64, return_tensors="pt"
            ).to(self.device)
            with torch.no_grad():
                logits = self.model(**enc).logits
                probs = torch.softmax(logits, dim=-1).cpu().numpy()[0]
        else:
            probs = self.model.predict_proba([clean])[0]

        pred_id = int(np.argmax(probs))
        intent = LABELS[pred_id]
        confidence = round(float(probs[pred_id]), 4)

        if (
            intent != "lainnya_out_of_context"
            and confidence < self.confidence_threshold
        ):
            intent = "lainnya_out_of_context"

        action = ACTION_MAP[intent]

        canned_reply = None
        if action == "reject_ooc":
            canned_reply = OOC_POLITE_REPLY
        elif action == "escalate_ticket":
            canned_reply = TICKET_ESCALATION_REPLY

        return {
            "intent": intent,
            "confidence": confidence,
            "action": action,
            "canned_reply": canned_reply,
            "all_scores": {
                LABELS[i]: round(float(probs[i]), 4) for i in range(len(LABELS))
            },
        }


if __name__ == "__main__":
    router = IntentRouter(model="indobert")
    samples = [
        "Min, harga kamar Deluxe per bulan berapa dan udah termasuk WiFi?",
        "Kalau saya booking Exclusive 3 bulan plus laundry totalnya berapa?",
        "Lapor min, AC kamar D10 bocor dari semalam",
        "Bagaimana resep nasi goreng kampung yang enak?",
    ]
    for s in samples:
        res = router.predict(s)
        print(f"Input  : {s}")
        print(
            f"Output : intent={res['intent']} | conf={res['confidence']} | action={res['action']}\n"
        )
