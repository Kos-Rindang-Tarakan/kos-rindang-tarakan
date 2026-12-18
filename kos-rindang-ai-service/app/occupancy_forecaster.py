import json
import warnings
from datetime import date
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from statsmodels.tsa.holtwinters import ExponentialSmoothing

HISTORY_MONTHS = 12
# Rentang ramalan sama dengan notebook DS: persentil ke-80 galat uji bergulir mulai bulan ke-24.
BACKTEST_START = 24
RANGE_QUANTILE = 0.8


class OccupancyForecaster:
    def __init__(self, model_dir: str | Path | None = None):
        root = Path(__file__).resolve().parent.parent
        folder = (
            Path(model_dir)
            if model_dir
            else root / "models" / "forecast_holtwinters_best"
        )
        model_path = folder / "forecast_okupansi.joblib"
        info_path = folder / "forecast_info.json"
        if not model_path.exists() or not info_path.exists():
            raise FileNotFoundError(
                f"Model forecasting belum ditemukan di {folder} (butuh forecast_okupansi.joblib dan forecast_info.json)."
            )

        model = joblib.load(model_path)
        info = json.loads(info_path.read_text(encoding="utf-8"))
        self.model_name = info["nama_model"]
        self.total_rooms = sum(info["jumlah_kamar"].values())
        last_month = pd.Period(info["data_terakhir"], freq="M")
        self.last_month = last_month
        horizon = info["horizon_ramalan_bulan"]

        # Model hanya menyimpan deret latih (tanpa tanggal); bulan diambil dari data_terakhir.
        history = np.asarray(model.model.endog, dtype=float)
        half_width = self._range_half_width(model.model, history, horizon)
        predicted = np.asarray(model.forecast(horizon), dtype=float)

        self.historical = [
            {
                "month": str(last_month - (HISTORY_MONTHS - 1 - i)),
                "occupancy_rate": self._rate(v),
            }
            for i, v in enumerate(history[-HISTORY_MONTHS:])
        ]
        self.forecast = [
            {
                "month": str(last_month + 1 + i),
                "predicted_occupancy_rate": self._rate(v),
                "lower_bound": self._rate(v - half_width),
                "upper_bound": self._rate(v + half_width),
            }
            for i, v in enumerate(predicted)
        ]

    def _rate(self, rooms: float) -> float:
        return round(
            float(np.clip(rooms, 0, self.total_rooms)) / self.total_rooms * 100, 1
        )

    @staticmethod
    def _range_half_width(spec, history: np.ndarray, horizon: int) -> float:
        def refit(series: np.ndarray) -> np.ndarray:
            with warnings.catch_warnings():
                warnings.simplefilter(
                    "ignore"
                )  # ConvergenceWarning pada potongan deret pendek
                return (
                    ExponentialSmoothing(
                        series,
                        trend=spec.trend,
                        seasonal=spec.seasonal,
                        seasonal_periods=spec.seasonal_periods,
                        initialization_method="estimated",
                    )
                    .fit()
                    .forecast(horizon)
                )

        errors = [
            np.abs(history[i : i + horizon] - refit(history[:i]))
            for i in range(BACKTEST_START, len(history) - horizon + 1)
        ]
        return float(np.quantile(np.concatenate(errors), RANGE_QUANTILE))

    def predict(self, months_ahead: int, on: date) -> dict:
        month = pd.Period(on, freq="M")
        # Ramalan dimulai dari bulan setelah `on`, jadi bulan terakhir yang diterima adalah sebelum bulan ramalan terakhir.
        last_start = self.last_month + len(self.forecast) - 1
        if not self.last_month <= month <= last_start:
            raise ValueError(
                f"Tanggal {on} di luar jangkauan model. Gunakan tanggal {self.last_month.start_time:%Y-%m-%d} "
                f"sampai {last_start.end_time:%Y-%m-%d}; di luar itu model perlu dilatih ulang dengan data okupansi terbaru."
            )
        remaining = self.forecast[(month - self.last_month).n :]
        forecast = remaining[:months_ahead]

        messages = []
        if months_ahead > len(remaining):
            messages.append(
                f"Model hanya meramal sampai {remaining[-1]['month']}, sehingga hanya {len(forecast)} "
                f"dari {months_ahead} bulan yang tersedia. Model perlu dilatih ulang dengan data terbaru."
            )
        return {
            "total_rooms": self.total_rooms,
            "historical": self.historical,
            "forecast": forecast,
            "warnings": messages,
        }


if __name__ == "__main__":
    fc = OccupancyForecaster()

    res = fc.predict(6, date(2026, 11, 1))
    print(res["forecast"][0])
    assert [p["month"] for p in res["forecast"]] == [
        "2026-12",
        "2027-01",
        "2027-02",
        "2027-03",
        "2027-04",
        "2027-05",
    ]
    first = res["forecast"][0]
    # Sama dengan forecast(6) DS (34,33 kamar) dan rentang Total di ramalan_okupansi.csv
    assert (
        first["predicted_occupancy_rate"],
        first["lower_bound"],
        first["upper_bound"],
    ) == (74.6, 73.6, 75.7), first
    assert len(res["historical"]) == 12 and res["historical"][-1]["month"] == "2026-11"
    assert res["warnings"] == []

    dec = fc.predict(3, date(2026, 12, 14))
    assert [p["month"] for p in dec["forecast"]] == ["2027-01", "2027-02", "2027-03"]

    later = fc.predict(6, date(2027, 2, 1))
    assert [p["month"] for p in later["forecast"]] == ["2027-03", "2027-04", "2027-05"]
    assert len(later["warnings"]) == 1
    assert [p["month"] for p in fc.predict(1, date(2027, 4, 30))["forecast"]] == [
        "2027-05"
    ]

    for outside in (date(2026, 10, 31), date(2027, 5, 1)):
        try:
            fc.predict(3, outside)
            raise AssertionError(f"{outside} seharusnya ditolak")
        except ValueError:
            pass
    print("OK: ramalan Desember 2026 = 74,6% (73,6-75,7%), sama dengan notebook DS.")
