import json
from pathlib import Path
from typing import get_args

import joblib
import pandas as pd

from app.schemas import ExtraFacility, Gender, MainReason, OccupationCategory

# Request field -> kolom model (nama harus sama persis dengan data latih DS)
FIELD_TO_COLUMN = {
    "occupation_category": "Kategori_Pekerjaan",
    "gender": "Jenis_Kelamin",
    "main_reason": "Alasan_Utama_Memilih",
    "desired_extra_facility": "Fasilitas_Tambahan_Diinginkan",
    "age": "Usia",
    "distance_to_work_km": "Jarak_ke_Tempat_Kerja_Km",
}
SCHEMA_CATEGORIES = {
    "Kategori_Pekerjaan": OccupationCategory,
    "Jenis_Kelamin": Gender,
    "Alasan_Utama_Memilih": MainReason,
    "Fasilitas_Tambahan_Diinginkan": ExtraFacility,
}
ROOM_TYPES = {"Exclusive": ["Exclusive"], "Standar": ["Ekonomi", "Deluxe"]}
CLOSE_CALL_GAP = 0.10


class RoomRecommender:
    def __init__(self, model_dir: str | Path | None = None):
        root = Path(__file__).resolve().parent.parent
        folder = (
            Path(model_dir)
            if model_dir
            else root / "models" / "recommendation_logreg_best"
        )
        model_path = folder / "model_rekomendasi.joblib"
        info_path = folder / "model_info.json"
        if not model_path.exists() or not info_path.exists():
            raise FileNotFoundError(
                f"Model rekomendasi belum ditemukan di {folder} (butuh model_rekomendasi.joblib dan model_info.json)."
            )

        self.model = joblib.load(model_path)
        self.info = json.loads(info_path.read_text(encoding="utf-8"))
        self.classes = [str(c) for c in self.model.named_steps["model"].classes_]
        self.ranges = self.info["rentang_numerik"]
        self.note = self.info["catatan"]

        # Pastikan model hasil retrain DS tidak diam-diam berbeda dengan validasi API
        for column, literal in SCHEMA_CATEGORIES.items():
            if sorted(self.info["nilai_kategori_valid"][column]) != sorted(
                get_args(literal)
            ):
                raise ValueError(
                    f"Kategori '{column}' pada model_info.json tidak sama dengan app/schemas.py. Perbarui schema."
                )

    def predict(self, profile: dict) -> dict:
        row = {
            FIELD_TO_COLUMN[k]: v for k, v in profile.items() if k in FIELD_TO_COLUMN
        }
        probs = self.model.predict_proba(pd.DataFrame([row]))[0]
        probabilities = {c: round(float(p), 4) for c, p in zip(self.classes, probs)}
        recommended = max(probabilities, key=lambda c: probabilities[c])

        warnings = []
        for column, label in (
            ("Usia", "Usia"),
            ("Jarak_ke_Tempat_Kerja_Km", "Jarak ke tempat kerja"),
        ):
            lo, hi = self.ranges[column]
            if not lo <= row[column] <= hi:
                warnings.append(
                    f"{label} {row[column]} di luar rentang data latih ({lo:g}-{hi:g}), hasil kurang dapat diandalkan."
                )
        p = sorted(probabilities.values())
        if p[-1] - p[0] < CLOSE_CALL_GAP:
            warnings.append(
                "Peluang kedua tipe hampir sama, rekomendasi belum meyakinkan."
            )

        return {
            "recommended_type": recommended,
            "room_types": ROOM_TYPES[recommended],
            "probabilities": probabilities,
            "warnings": warnings,
        }


if __name__ == "__main__":
    rec = RoomRecommender()
    res = rec.predict(
        {
            "occupation_category": "Pekerja kantoran",
            "gender": "Perempuan",
            "main_reason": "Lokasi dekat tempat kerja",
            "desired_extra_facility": "WiFi lebih cepat",
            "age": 29,
            "distance_to_work_km": 2.0,
        }
    )
    print(res)
    assert res["recommended_type"] == "Exclusive"
    assert abs(res["probabilities"]["Exclusive"] - 0.704) < 0.001, res
    assert res["warnings"] == []
    print("OK: hasil sama dengan contoh README DS (Exclusive 0,704).")
