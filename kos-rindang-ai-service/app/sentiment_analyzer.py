from pathlib import Path

import joblib
import numpy as np
import torch
from transformers import AutoModelForSequenceClassification, AutoTokenizer

from app.preprocessing import preprocess_text

SENTIMENT_LABELS = ["Negatif", "Positif"]


class SentimentAnalyzer:
    def __init__(
        self,
        model_dir: str | Path | None = None,
        model: str = "linearsvc",
    ):
        root = Path(__file__).resolve().parent.parent
        self.model_name = model

        if model == "linearsvc":
            path = (
                Path(model_dir)
                if model_dir
                else root
                / "models"
                / "sentiment_tfidf_linearsvc_best"
                / "sentiment_tfidf_linearsvc.joblib"
            )
            if not path.exists():
                raise FileNotFoundError(
                    f"Model sentimen LinearSVC belum ditemukan di {path}. Jalankan training terlebih dahulu."
                )
            self.model = joblib.load(path)
        elif model == "indobert":
            path = (
                str(model_dir)
                if model_dir
                else "mcqeems/kos-rindang-indobert-sentiment"
            )
            if not Path(path).exists() and "/" not in path:
                raise FileNotFoundError(
                    f"Model sentimen IndoBERT tidak ditemukan di {path}."
                )
            self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
            self.tokenizer = AutoTokenizer.from_pretrained(path)
            self.model = AutoModelForSequenceClassification.from_pretrained(path).to(
                self.device
            )
            self.model.eval()
        else:
            raise ValueError("SENTIMENT_MODEL harus 'linearsvc' atau 'indobert'")

    def predict(self, review_text: str) -> dict:
        clean = preprocess_text(review_text)
        if self.model_name == "indobert":
            enc = self.tokenizer(
                clean, truncation=True, padding=True, max_length=96, return_tensors="pt"
            ).to(self.device)
            with torch.no_grad():
                logits = self.model(**enc).logits
                probs = torch.softmax(logits, dim=-1).cpu().numpy()[0]
        else:
            probs = self.model.predict_proba([clean])[0]

        pred_id = int(np.argmax(probs))
        return {
            "sentiment": SENTIMENT_LABELS[pred_id],
            "label_id": pred_id,
            "confidence": round(float(probs[pred_id]), 4),
            "scores": {
                "Negatif": round(float(probs[0]), 4),
                "Positif": round(float(probs[1]), 4),
            },
        }


if __name__ == "__main__":
    analyzer = SentimentAnalyzer(model="linearsvc")
    for text in [
        "AC dingin, WiFi kencang, admin ramah banget. Betah 6 bulan di sini!",
        "Air sering mati pagi hari dan kamar mandi umum kotor, kecewa.",
    ]:
        print(text, "->", analyzer.predict(text))
