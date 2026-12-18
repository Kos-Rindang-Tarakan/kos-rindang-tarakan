"""
Training & Perbandingan Model Klasifikasi Intent (4 Kelas) — Kos Rindang Tarakan
Tim Capstone A26-CS003 (Asah 2026) — Role: Next-Gen AI Engineer

Eksperimen yang dijalankan:
1. TF-IDF + LinearSVC (Baseline)
2. TF-IDF + LinearSVC (Class Weight Balanced + GridSearchCV Tuning + Calibrated Probability)
3. TF-IDF + LinearSVC (SMOTE + GridSearchCV Tuning)
4. IndoBERT (indobenchmark/indobert-base-p1 + Weighted CrossEntropyLoss)

Evaluasi dilakukan pada test.csv (Macro F1-Score, Accuracy, Per-Class F1)
serta ooc_test_15.csv (15 pertanyaan luar konteks untuk README & QA).

Jalankan dari root proyek:
    python3 -m training.CHAT_intent_classification.train_and_evaluate
"""

import json
import os
import random
import time
from pathlib import Path

import joblib
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
import torch
import torch.nn as nn
from imblearn.over_sampling import SMOTE
from imblearn.pipeline import Pipeline as ImbPipeline
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
)
from sklearn.model_selection import GridSearchCV, StratifiedKFold
from sklearn.pipeline import Pipeline
from sklearn.svm import LinearSVC
from torch.utils.data import DataLoader, Dataset
from transformers import (
    AutoModelForSequenceClassification,
    AutoTokenizer,
    get_linear_schedule_with_warmup,
)

from app.preprocessing import preprocess_text

SEED = 42
INDOBERT_MODEL_NAME = "indobenchmark/indobert-base-p1"
LABELS = [
    "tanya_info_kamar",
    "simulasi_dan_pemesanan",
    "keluhan_fasilitas",
    "lainnya_out_of_context",
]


def set_seed(seed: int = SEED):
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)


def get_dir_size_mb(path: Path) -> float:
    if path.is_file():
        return round(path.stat().st_size / (1024 * 1024), 3)
    total = sum(f.stat().st_size for f in path.rglob("*") if f.is_file())
    return round(total / (1024 * 1024), 3)


def evaluate_predictions(y_true, y_pred, label_names=LABELS) -> dict:
    macro_f1 = f1_score(y_true, y_pred, average="macro")
    weighted_f1 = f1_score(y_true, y_pred, average="weighted")
    acc = accuracy_score(y_true, y_pred)
    report = classification_report(
        y_true, y_pred, target_names=label_names, output_dict=True, zero_division=0
    )
    per_class_f1 = {lbl: round(report[lbl]["f1-score"], 4) for lbl in label_names}
    cm = confusion_matrix(y_true, y_pred).tolist()
    return {
        "accuracy": round(float(acc), 4),
        "macro_f1": round(float(macro_f1), 4),
        "weighted_f1": round(float(weighted_f1), 4),
        "per_class_f1": per_class_f1,
        "confusion_matrix": cm,
    }


class IntentTorchDataset(Dataset):
    def __init__(self, texts, labels, tokenizer, max_len=64):
        self.texts = list(texts)
        self.labels = list(labels)
        self.tokenizer = tokenizer
        self.max_len = max_len

    def __len__(self):
        return len(self.texts)

    def __getitem__(self, idx):
        enc = self.tokenizer(
            self.texts[idx],
            truncation=True,
            padding="max_length",
            max_length=self.max_len,
            return_tensors="pt",
        )
        return {
            "input_ids": enc["input_ids"].squeeze(0),
            "attention_mask": enc["attention_mask"].squeeze(0),
            "labels": torch.tensor(self.labels[idx], dtype=torch.long),
        }


def train_indobert(train_df, val_df, test_df, ooc_df, save_dir: Path):
    print(
        "\n[4/4] Melatih IndoBERT (indobenchmark/indobert-base-p1) dengan Weighted CrossEntropy..."
    )
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    torch.set_num_threads(os.cpu_count() or 2)

    tokenizer = AutoTokenizer.from_pretrained(INDOBERT_MODEL_NAME)
    model = AutoModelForSequenceClassification.from_pretrained(
        INDOBERT_MODEL_NAME,
        num_labels=len(LABELS),
        id2label={i: l for i, l in enumerate(LABELS)},
        label2id={l: i for i, l in enumerate(LABELS)},
    ).to(device)

    train_ds = IntentTorchDataset(
        train_df["clean_text"], train_df["label_id"], tokenizer, max_len=64
    )
    val_ds = IntentTorchDataset(
        val_df["clean_text"], val_df["label_id"], tokenizer, max_len=64
    )
    test_ds = IntentTorchDataset(
        test_df["clean_text"], test_df["label_id"], tokenizer, max_len=64
    )
    ooc_ds = IntentTorchDataset(
        ooc_df["clean_text"], ooc_df["expected_label_id"], tokenizer, max_len=64
    )

    train_loader = DataLoader(train_ds, batch_size=16, shuffle=True)
    val_loader = DataLoader(val_ds, batch_size=32, shuffle=False)
    test_loader = DataLoader(test_ds, batch_size=32, shuffle=False)
    ooc_loader = DataLoader(ooc_ds, batch_size=15, shuffle=False)

    # Inverse-frequency class weights untuk menangani class imbalance
    class_counts = np.bincount(train_df["label_id"].values, minlength=len(LABELS))
    class_weights = len(train_df) / (len(LABELS) * class_counts.astype(np.float32))
    weights_tensor = torch.tensor(class_weights, dtype=torch.float32).to(device)
    criterion = nn.CrossEntropyLoss(weight=weights_tensor)

    epochs = 3
    optimizer = torch.optim.AdamW(model.parameters(), lr=3e-5, weight_decay=0.01)
    total_steps = len(train_loader) * epochs
    scheduler = get_linear_schedule_with_warmup(
        optimizer,
        num_warmup_steps=int(0.1 * total_steps),
        num_training_steps=total_steps,
    )

    def predict_loader(loader):
        model.eval()
        preds, probs = [], []
        with torch.no_grad():
            for batch in loader:
                input_ids = batch["input_ids"].to(device)
                attention_mask = batch["attention_mask"].to(device)
                outputs = model(input_ids=input_ids, attention_mask=attention_mask)
                p = torch.softmax(outputs.logits, dim=-1).cpu().numpy()
                preds.extend(np.argmax(p, axis=-1).tolist())
                probs.extend(np.max(p, axis=-1).tolist())
        return preds, probs

    t0 = time.perf_counter()
    best_val_f1 = -1.0
    best_state = None
    history = []

    for epoch in range(1, epochs + 1):
        model.train()
        total_loss = 0.0
        for batch in train_loader:
            optimizer.zero_grad()
            input_ids = batch["input_ids"].to(device)
            attention_mask = batch["attention_mask"].to(device)
            labels = batch["labels"].to(device)
            outputs = model(input_ids=input_ids, attention_mask=attention_mask)
            loss = criterion(outputs.logits, labels)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            scheduler.step()
            total_loss += loss.item()

        val_preds, _ = predict_loader(val_loader)
        val_f1 = f1_score(val_df["label_id"], val_preds, average="macro")
        avg_loss = total_loss / len(train_loader)
        history.append(
            {
                "epoch": epoch,
                "train_loss": round(avg_loss, 4),
                "val_macro_f1": round(val_f1, 4),
            }
        )
        print(
            f"   Epoch {epoch}/{epochs} | train_loss={avg_loss:.4f} | val_macro_f1={val_f1:.4f}"
        )

        if val_f1 > best_val_f1:
            best_val_f1 = val_f1
            best_state = {k: v.cpu().clone() for k, v in model.state_dict().items()}

    train_time_s = round(time.perf_counter() - t0, 2)
    model.load_state_dict(best_state)
    model.to(device)

    # Evaluasi test & OOC 15
    test_preds, _ = predict_loader(test_loader)
    ooc_preds, ooc_confs = predict_loader(ooc_loader)
    test_metrics = evaluate_predictions(test_df["label_id"], test_preds)
    ooc_acc = accuracy_score(ooc_df["expected_label_id"], ooc_preds)

    # Ukur latency inferensi rata-rata per 1 pesan (CPU)
    sample_texts = test_df["clean_text"].tolist()[:20]
    model.eval()
    t_inf0 = time.perf_counter()
    with torch.no_grad():
        for txt in sample_texts:
            enc = tokenizer(
                txt, truncation=True, padding=True, max_length=64, return_tensors="pt"
            ).to(device)
            _ = model(**enc)
    avg_latency_ms = round(
        ((time.perf_counter() - t_inf0) / len(sample_texts)) * 1000, 2
    )

    save_dir.mkdir(parents=True, exist_ok=True)
    model.save_pretrained(save_dir)
    tokenizer.save_pretrained(save_dir)
    size_mb = get_dir_size_mb(save_dir)

    return {
        "model_name": "IndoBERT (indobert-base-p1 + Weighted Loss)",
        "val_macro_f1": round(float(best_val_f1), 4),
        "test_metrics": test_metrics,
        "ooc_15_correct": int(sum(p == 3 for p in ooc_preds)),
        "ooc_15_total": len(ooc_preds),
        "ooc_15_accuracy": round(float(ooc_acc), 4),
        "ooc_preds": ooc_preds,
        "ooc_confs": [round(float(c), 4) for c in ooc_confs],
        "train_time_sec": train_time_s,
        "avg_inference_latency_ms": avg_latency_ms,
        "model_size_mb": size_mb,
        "history": history,
        "test_preds": test_preds,
    }


def main():
    set_seed(SEED)
    task_dir = Path(__file__).resolve().parent
    project_root = task_dir.parents[1]
    data_dir = task_dir / "data" / "intent"
    models_dir = project_root / "models"
    reports_dir = task_dir / "reports"
    models_dir.mkdir(parents=True, exist_ok=True)
    reports_dir.mkdir(parents=True, exist_ok=True)

    train_df = pd.read_csv(data_dir / "train.csv")
    val_df = pd.read_csv(data_dir / "val.csv")
    test_df = pd.read_csv(data_dir / "test.csv")
    ooc_df = pd.read_csv(data_dir / "ooc_test_15.csv")

    for df in (train_df, val_df, test_df, ooc_df):
        df["clean_text"] = df["text"].apply(preprocess_text)

    results = []

    # ------------------------------------------------------------------
    # 1. TF-IDF + LinearSVC (Baseline)
    # ------------------------------------------------------------------
    print("[1/4] Melatih TF-IDF + LinearSVC (Baseline)...")
    t0 = time.perf_counter()
    pipe_base = Pipeline(
        [
            ("tfidf", TfidfVectorizer(ngram_range=(1, 1), max_features=3000)),
            ("clf", LinearSVC(C=1.0, random_state=SEED)),
        ]
    )
    pipe_base.fit(train_df["clean_text"], train_df["label_id"])
    t_base = round(time.perf_counter() - t0, 2)

    val_f1_base = f1_score(
        val_df["label_id"], pipe_base.predict(val_df["clean_text"]), average="macro"
    )
    test_preds_base = pipe_base.predict(test_df["clean_text"])
    ooc_preds_base = pipe_base.predict(ooc_df["clean_text"])

    t_inf0 = time.perf_counter()
    for txt in test_df["clean_text"].tolist()[:50]:
        _ = pipe_base.predict([txt])
    lat_base = round(((time.perf_counter() - t_inf0) / 50) * 1000, 3)

    results.append(
        {
            "model_name": "TF-IDF + LinearSVC (Baseline)",
            "val_macro_f1": round(float(val_f1_base), 4),
            "test_metrics": evaluate_predictions(test_df["label_id"], test_preds_base),
            "ooc_15_correct": int(sum(p == 3 for p in ooc_preds_base)),
            "ooc_15_total": len(ooc_preds_base),
            "ooc_15_accuracy": round(
                float(accuracy_score(ooc_df["expected_label_id"], ooc_preds_base)), 4
            ),
            "ooc_preds": ooc_preds_base.tolist(),
            "train_time_sec": t_base,
            "avg_inference_latency_ms": lat_base,
            "model_size_mb": None,
            "test_preds": test_preds_base.tolist(),
        }
    )

    # ------------------------------------------------------------------
    # 2. TF-IDF + LinearSVC (Class Weight Balanced + GridSearchCV + Calibration)
    # ------------------------------------------------------------------
    print("[2/4] Melatih TF-IDF + LinearSVC (Class Weight Balanced + GridSearchCV)...")
    t0 = time.perf_counter()
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)
    pipe_cw = Pipeline(
        [
            ("tfidf", TfidfVectorizer(sublinear_tf=True)),
            ("clf", LinearSVC(class_weight="balanced", random_state=SEED)),
        ]
    )
    param_grid_cw = {
        "tfidf__ngram_range": [(1, 1), (1, 2)],
        "tfidf__min_df": [1, 2],
        "clf__C": [0.25, 0.5, 1.0, 2.0],
    }
    gs_cw = GridSearchCV(pipe_cw, param_grid_cw, scoring="f1_macro", cv=cv, n_jobs=-1)
    gs_cw.fit(train_df["clean_text"], train_df["label_id"])
    best_cw_raw = gs_cw.best_estimator_

    # Kalibrasi probabilitas agar FastAPI mendapat confidence score [0, 1]
    best_cw_calibrated = Pipeline(
        [
            ("tfidf", best_cw_raw.named_steps["tfidf"]),
            (
                "clf",
                CalibratedClassifierCV(
                    best_cw_raw.named_steps["clf"], cv=5, method="sigmoid"
                ),
            ),
        ]
    )
    best_cw_calibrated.fit(train_df["clean_text"], train_df["label_id"])
    t_cw = round(time.perf_counter() - t0, 2)

    val_f1_cw = f1_score(
        val_df["label_id"],
        best_cw_calibrated.predict(val_df["clean_text"]),
        average="macro",
    )
    test_preds_cw = best_cw_calibrated.predict(test_df["clean_text"])
    ooc_probs_cw = best_cw_calibrated.predict_proba(ooc_df["clean_text"])
    ooc_preds_cw = np.argmax(ooc_probs_cw, axis=1)
    ooc_confs_cw = np.max(ooc_probs_cw, axis=1)

    t_inf0 = time.perf_counter()
    for txt in test_df["clean_text"].tolist()[:50]:
        _ = best_cw_calibrated.predict_proba([txt])
    lat_cw = round(((time.perf_counter() - t_inf0) / 50) * 1000, 3)

    cw_dir = models_dir / "intent_tfidf_linearsvc_best"
    cw_dir.mkdir(parents=True, exist_ok=True)
    cw_model_path = cw_dir / "intent_tfidf_linearsvc.joblib"
    joblib.dump(best_cw_calibrated, cw_model_path)
    cw_size_mb = get_dir_size_mb(cw_model_path)

    results.append(
        {
            "model_name": "TF-IDF + LinearSVC (Class Weight + Tuned)",
            "best_params": gs_cw.best_params_,
            "val_macro_f1": round(float(val_f1_cw), 4),
            "test_metrics": evaluate_predictions(test_df["label_id"], test_preds_cw),
            "ooc_15_correct": int(sum(p == 3 for p in ooc_preds_cw)),
            "ooc_15_total": len(ooc_preds_cw),
            "ooc_15_accuracy": round(
                float(accuracy_score(ooc_df["expected_label_id"], ooc_preds_cw)), 4
            ),
            "ooc_preds": ooc_preds_cw.tolist(),
            "ooc_confs": [round(float(c), 4) for c in ooc_confs_cw],
            "train_time_sec": t_cw,
            "avg_inference_latency_ms": lat_cw,
            "model_size_mb": cw_size_mb,
            "test_preds": test_preds_cw.tolist(),
        }
    )

    # ------------------------------------------------------------------
    # 3. TF-IDF + LinearSVC (SMOTE + GridSearchCV)
    # ------------------------------------------------------------------
    print("[3/4] Melatih TF-IDF + LinearSVC (SMOTE + GridSearchCV)...")
    t0 = time.perf_counter()
    pipe_smote = ImbPipeline(
        [
            ("tfidf", TfidfVectorizer(sublinear_tf=True)),
            ("smote", SMOTE(random_state=SEED)),
            ("clf", LinearSVC(random_state=SEED)),
        ]
    )
    param_grid_smote = {
        "tfidf__ngram_range": [(1, 1), (1, 2)],
        "clf__C": [0.5, 1.0, 2.0],
    }
    gs_smote = GridSearchCV(
        pipe_smote, param_grid_smote, scoring="f1_macro", cv=cv, n_jobs=-1
    )
    gs_smote.fit(train_df["clean_text"], train_df["label_id"])
    best_smote = gs_smote.best_estimator_
    t_smote = round(time.perf_counter() - t0, 2)

    val_f1_smote = f1_score(
        val_df["label_id"], best_smote.predict(val_df["clean_text"]), average="macro"
    )
    test_preds_smote = best_smote.predict(test_df["clean_text"])
    ooc_preds_smote = best_smote.predict(ooc_df["clean_text"])

    t_inf0 = time.perf_counter()
    for txt in test_df["clean_text"].tolist()[:50]:
        _ = best_smote.predict([txt])
    lat_smote = round(((time.perf_counter() - t_inf0) / 50) * 1000, 3)

    results.append(
        {
            "model_name": "TF-IDF + LinearSVC (SMOTE + Tuned)",
            "best_params": gs_smote.best_params_,
            "val_macro_f1": round(float(val_f1_smote), 4),
            "test_metrics": evaluate_predictions(test_df["label_id"], test_preds_smote),
            "ooc_15_correct": int(sum(p == 3 for p in ooc_preds_smote)),
            "ooc_15_total": len(ooc_preds_smote),
            "ooc_15_accuracy": round(
                float(accuracy_score(ooc_df["expected_label_id"], ooc_preds_smote)), 4
            ),
            "ooc_preds": ooc_preds_smote.tolist(),
            "train_time_sec": t_smote,
            "avg_inference_latency_ms": lat_smote,
            "model_size_mb": cw_size_mb,
            "test_preds": test_preds_smote.tolist(),
        }
    )

    # ------------------------------------------------------------------
    # 4. IndoBERT (indobenchmark/indobert-base-p1 + Weighted CrossEntropy)
    # ------------------------------------------------------------------
    indobert_dir = models_dir / "intent_indobert_best"
    indobert_res = train_indobert(train_df, val_df, test_df, ooc_df, indobert_dir)
    results.append(indobert_res)

    # ------------------------------------------------------------------
    # Simpan Ringkasan Evaluasi & Hasil 15 Tes OOC
    # ------------------------------------------------------------------
    ooc_export = ooc_df[["id", "sub_topic", "text", "expected_intent"]].copy()
    ooc_export["pred_linearsvc_cw"] = [LABELS[p] for p in results[1]["ooc_preds"]]
    ooc_export["conf_linearsvc_cw"] = results[1]["ooc_confs"]
    ooc_export["pred_indobert"] = [LABELS[p] for p in indobert_res["ooc_preds"]]
    ooc_export["conf_indobert"] = indobert_res["ooc_confs"]
    ooc_export["match_linearsvc_cw"] = (
        ooc_export["pred_linearsvc_cw"] == ooc_export["expected_intent"]
    )
    ooc_export["match_indobert"] = (
        ooc_export["pred_indobert"] == ooc_export["expected_intent"]
    )
    ooc_export.to_csv(reports_dir / "ooc_test_15_results.csv", index=False)

    # Hapus list panjang sebelum dump JSON ringkasan
    summary_clean = []
    for r in results:
        item = {
            k: v
            for k, v in r.items()
            if k not in ("test_preds", "ooc_preds", "ooc_confs")
        }
        summary_clean.append(item)

    with (reports_dir / "evaluation_summary.json").open("w", encoding="utf-8") as f:
        json.dump(summary_clean, f, indent=2, ensure_ascii=False)

    # ------------------------------------------------------------------
    # Visualisasi Perbandingan & Confusion Matrix
    # ------------------------------------------------------------------
    names_short = [
        "LinearSVC\n(Baseline)",
        "LinearSVC\n(ClassWeight+Tuned)",
        "LinearSVC\n(SMOTE+Tuned)",
        "IndoBERT\n(Weighted Loss)",
    ]
    macro_f1s = [r["test_metrics"]["macro_f1"] for r in results]
    ooc_accs = [r["ooc_15_accuracy"] for r in results]

    fig, ax = plt.subplots(figsize=(9, 4.8))
    x = np.arange(len(names_short))
    w = 0.36
    b1 = ax.bar(
        x - w / 2,
        macro_f1s,
        w,
        label="Test Macro F1-Score (132 sampel)",
        color="#1f77b4",
    )
    b2 = ax.bar(
        x + w / 2, ooc_accs, w, label="Akurasi 15 Tes Out-of-Context", color="#ff7f0e"
    )
    ax.set_ylim(0, 1.15)
    ax.set_ylabel("Skor (0.0 – 1.0)")
    ax.set_title(
        "Perbandingan Model Klasifikasi Intent (4 Kelas) — Kos Rindang Tarakan"
    )
    ax.set_xticks(x)
    ax.set_xticklabels(names_short)
    ax.legend(loc="lower right")
    ax.grid(axis="y", linestyle="--", alpha=0.4)
    for bars in (b1, b2):
        for bar in bars:
            h = bar.get_height()
            ax.annotate(
                f"{h:.3f}",
                xy=(bar.get_x() + bar.get_width() / 2, h),
                xytext=(0, 4),
                textcoords="offset points",
                ha="center",
                fontsize=9,
                fontweight="bold",
            )
    plt.tight_layout()
    plt.savefig(reports_dir / "model_comparison_f1.png", dpi=160)
    plt.close()

    # Confusion Matrix: Best LinearSVC (Class Weight) vs IndoBERT
    short_labels = ["info_kamar", "simulasi_pesan", "keluhan", "out_of_ctx"]
    fig, axes = plt.subplots(1, 2, figsize=(11, 4.5))
    for ax, res, title in [
        (axes[0], results[1], "TF-IDF + LinearSVC (Class Weight + Tuned)"),
        (axes[1], indobert_res, "IndoBERT (Weighted CrossEntropy)"),
    ]:
        cm = np.array(res["test_metrics"]["confusion_matrix"])
        sns.heatmap(
            cm,
            annot=True,
            fmt="d",
            cmap="Blues",
            xticklabels=short_labels,
            yticklabels=short_labels,
            ax=ax,
        )
        ax.set_title(title, fontsize=10, fontweight="bold")
        ax.set_xlabel("Prediksi")
        ax.set_ylabel("Aktual")
    plt.tight_layout()
    plt.savefig(reports_dir / "confusion_matrices.png", dpi=160)
    plt.close()

    print("\n=== RINGKASAN HASIL EVALUASI ===")
    for r in summary_clean:
        print(
            f"- {r['model_name']} | Val F1: {r['val_macro_f1']} | "
            f"Test Macro F1: {r['test_metrics']['macro_f1']} | "
            f"OOC 15: {r['ooc_15_correct']}/15 ({r['ooc_15_accuracy']}) | "
            f"Latency: {r['avg_inference_latency_ms']} ms | Size: {r['model_size_mb']} MB"
        )


if __name__ == "__main__":
    main()
