"""
Training & Perbandingan Model Klasifikasi Sentimen Ulasan Pasca-Sewa (2 Kelas: Positif/Negatif)
Tim Capstone A26-CS003 (Asah 2026) — Role: Next-Gen AI Engineer

Eksperimen yang dijalankan:
1. TF-IDF + LinearSVC (Baseline)
2. TF-IDF + LinearSVC (Class Weight Balanced + GridSearchCV + Calibrated Probability)
3. TF-IDF + LinearSVC (SMOTE + GridSearchCV)
4. IndoBERT (indobenchmark/indobert-base-p1 + Weighted CrossEntropyLoss)

Jalankan dari root proyek:
    python3 -m training.REVIEW_sentiment_clasification.train_sentiment_and_evaluate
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
LABELS = ["Negatif", "Positif"]


def set_seed(seed: int = SEED):
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)


def get_size_mb(path: Path) -> float:
    if path.is_file():
        return round(path.stat().st_size / (1024 * 1024), 3)
    total = sum(f.stat().st_size for f in path.rglob("*") if f.is_file())
    return round(total / (1024 * 1024), 3)


def evaluate_preds(y_true, y_pred) -> dict:
    report = classification_report(
        y_true, y_pred, target_names=LABELS, output_dict=True, zero_division=0
    )
    return {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "macro_f1": round(float(f1_score(y_true, y_pred, average="macro")), 4),
        "weighted_f1": round(float(f1_score(y_true, y_pred, average="weighted")), 4),
        "per_class_f1": {lbl: round(report[lbl]["f1-score"], 4) for lbl in LABELS},
        "confusion_matrix": confusion_matrix(y_true, y_pred).tolist(),
    }


class SentimentTorchDataset(Dataset):
    def __init__(self, texts, labels, tokenizer, max_len=96):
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


def train_indobert_sentiment(train_df, val_df, test_df, edge_df, save_dir: Path):
    print("\n[4/4] Melatih IndoBERT Sentimen (indobenchmark/indobert-base-p1 + Weighted Loss)...")
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    tokenizer = AutoTokenizer.from_pretrained(INDOBERT_MODEL_NAME)
    model = AutoModelForSequenceClassification.from_pretrained(
        INDOBERT_MODEL_NAME,
        num_labels=len(LABELS),
        id2label={0: "Negatif", 1: "Positif"},
        label2id={"Negatif": 0, "Positif": 1},
    ).to(device)

    train_loader = DataLoader(SentimentTorchDataset(train_df["clean_text"], train_df["label_id"], tokenizer), batch_size=16, shuffle=True)
    val_loader = DataLoader(SentimentTorchDataset(val_df["clean_text"], val_df["label_id"], tokenizer), batch_size=32)
    test_loader = DataLoader(SentimentTorchDataset(test_df["clean_text"], test_df["label_id"], tokenizer), batch_size=32)
    edge_loader = DataLoader(SentimentTorchDataset(edge_df["clean_text"], edge_df["expected_label_id"], tokenizer), batch_size=10)

    counts = np.bincount(train_df["label_id"].values, minlength=2)
    weights = len(train_df) / (2.0 * counts.astype(np.float32))
    criterion = nn.CrossEntropyLoss(weight=torch.tensor(weights, dtype=torch.float32).to(device))

    epochs = 3
    optimizer = torch.optim.AdamW(model.parameters(), lr=3e-5, weight_decay=0.01)
    total_steps = len(train_loader) * epochs
    scheduler = get_linear_schedule_with_warmup(optimizer, int(0.1 * total_steps), total_steps)

    def predict_loader(loader):
        model.eval()
        preds, confs = [], []
        with torch.no_grad():
            for batch in loader:
                out = model(
                    input_ids=batch["input_ids"].to(device),
                    attention_mask=batch["attention_mask"].to(device),
                )
                p = torch.softmax(out.logits, dim=-1).cpu().numpy()
                preds.extend(np.argmax(p, axis=-1).tolist())
                confs.extend(np.max(p, axis=-1).tolist())
        return preds, confs

    t0 = time.perf_counter()
    best_val_f1 = -1.0
    best_state = None

    for epoch in range(1, epochs + 1):
        model.train()
        total_loss = 0.0
        for batch in train_loader:
            optimizer.zero_grad()
            out = model(
                input_ids=batch["input_ids"].to(device),
                attention_mask=batch["attention_mask"].to(device),
            )
            loss = criterion(out.logits, batch["labels"].to(device))
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            scheduler.step()
            total_loss += loss.item()

        val_preds, _ = predict_loader(val_loader)
        val_f1 = f1_score(val_df["label_id"], val_preds, average="macro")
        print(f"   Epoch {epoch}/{epochs} | train_loss={total_loss/len(train_loader):.4f} | val_macro_f1={val_f1:.4f}")
        if val_f1 > best_val_f1:
            best_val_f1 = val_f1
            best_state = {k: v.cpu().clone() for k, v in model.state_dict().items()}

    train_time = round(time.perf_counter() - t0, 2)
    model.load_state_dict(best_state)
    model.to(device)

    test_preds, _ = predict_loader(test_loader)
    edge_preds, edge_confs = predict_loader(edge_loader)

    # Latency per 1 review
    samples = test_df["clean_text"].tolist()[:20]
    t_inf0 = time.perf_counter()
    model.eval()
    with torch.no_grad():
        for txt in samples:
            enc = tokenizer(txt, truncation=True, padding=True, max_length=96, return_tensors="pt").to(device)
            _ = model(**enc)
    lat_ms = round(((time.perf_counter() - t_inf0) / len(samples)) * 1000, 2)

    save_dir.mkdir(parents=True, exist_ok=True)
    model.save_pretrained(save_dir)
    tokenizer.save_pretrained(save_dir)

    return {
        "model_name": "IndoBERT Sentimen (indobert-base-p1 + Weighted Loss)",
        "val_macro_f1": round(float(best_val_f1), 4),
        "test_metrics": evaluate_preds(test_df["label_id"], test_preds),
        "edge_10_correct": int(sum(p == y for p, y in zip(edge_preds, edge_df["expected_label_id"]))),
        "edge_10_accuracy": round(float(accuracy_score(edge_df["expected_label_id"], edge_preds)), 4),
        "edge_preds": edge_preds,
        "edge_confs": [round(float(c), 4) for c in edge_confs],
        "train_time_sec": train_time,
        "avg_inference_latency_ms": lat_ms,
        "model_size_mb": get_size_mb(save_dir),
    }


def main():
    set_seed(SEED)
    task_dir = Path(__file__).resolve().parent
    project_root = task_dir.parents[1]
    data_dir = task_dir / "data" / "sentiment"
    models_dir = project_root / "models"
    reports_dir = task_dir / "reports"
    models_dir.mkdir(parents=True, exist_ok=True)
    reports_dir.mkdir(parents=True, exist_ok=True)

    train_df = pd.read_csv(data_dir / "train.csv")
    val_df = pd.read_csv(data_dir / "val.csv")
    test_df = pd.read_csv(data_dir / "test.csv")
    edge_df = pd.read_csv(data_dir / "sentiment_edge_cases_10.csv")

    for df in (train_df, val_df, test_df, edge_df):
        df["clean_text"] = df["review_text"].apply(preprocess_text)

    results = []
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)

    # 1. Baseline
    print("[1/4] Melatih TF-IDF + LinearSVC (Baseline)...")
    t0 = time.perf_counter()
    pipe_base = Pipeline([("tfidf", TfidfVectorizer(ngram_range=(1, 1))), ("clf", LinearSVC(random_state=SEED))])
    pipe_base.fit(train_df["clean_text"], train_df["label_id"])
    t_base = round(time.perf_counter() - t0, 2)
    test_p_base = pipe_base.predict(test_df["clean_text"])
    edge_p_base = pipe_base.predict(edge_df["clean_text"])
    t_inf0 = time.perf_counter()
    for txt in test_df["clean_text"].tolist()[:50]:
        _ = pipe_base.predict([txt])
    lat_base = round(((time.perf_counter() - t_inf0) / 50) * 1000, 3)

    results.append({
        "model_name": "TF-IDF + LinearSVC (Baseline)",
        "val_macro_f1": round(float(f1_score(val_df["label_id"], pipe_base.predict(val_df["clean_text"]), average="macro")), 4),
        "test_metrics": evaluate_preds(test_df["label_id"], test_p_base),
        "edge_10_correct": int(sum(p == y for p, y in zip(edge_p_base, edge_df["expected_label_id"]))),
        "edge_10_accuracy": round(float(accuracy_score(edge_df["expected_label_id"], edge_p_base)), 4),
        "train_time_sec": t_base,
        "avg_inference_latency_ms": lat_base,
        "model_size_mb": None,
    })

    # 2. Class Weight + GridSearch + Calibrated
    print("[2/4] Melatih TF-IDF + LinearSVC (Class Weight + GridSearchCV + Calibration)...")
    t0 = time.perf_counter()
    pipe_cw = Pipeline([
        ("tfidf", TfidfVectorizer(sublinear_tf=True)),
        ("clf", LinearSVC(class_weight="balanced", random_state=SEED)),
    ])
    gs_cw = GridSearchCV(
        pipe_cw,
        {"tfidf__ngram_range": [(1, 1), (1, 2)], "tfidf__min_df": [1, 2], "clf__C": [0.25, 0.5, 1.0, 2.0]},
        scoring="f1_macro", cv=cv, n_jobs=-1,
    )
    gs_cw.fit(train_df["clean_text"], train_df["label_id"])
    best_cw_cal = Pipeline([
        ("tfidf", gs_cw.best_estimator_.named_steps["tfidf"]),
        ("clf", CalibratedClassifierCV(gs_cw.best_estimator_.named_steps["clf"], cv=5, method="sigmoid")),
    ])
    best_cw_cal.fit(train_df["clean_text"], train_df["label_id"])
    t_cw = round(time.perf_counter() - t0, 2)

    test_p_cw = best_cw_cal.predict(test_df["clean_text"])
    edge_probs_cw = best_cw_cal.predict_proba(edge_df["clean_text"])
    edge_p_cw = np.argmax(edge_probs_cw, axis=1)
    edge_c_cw = np.max(edge_probs_cw, axis=1)

    t_inf0 = time.perf_counter()
    for txt in test_df["clean_text"].tolist()[:50]:
        _ = best_cw_cal.predict_proba([txt])
    lat_cw = round(((time.perf_counter() - t_inf0) / 50) * 1000, 3)

    cw_dir = models_dir / "sentiment_tfidf_linearsvc_best"
    cw_dir.mkdir(parents=True, exist_ok=True)
    cw_path = cw_dir / "sentiment_tfidf_linearsvc.joblib"
    joblib.dump(best_cw_cal, cw_path)
    cw_size = get_size_mb(cw_path)

    results.append({
        "model_name": "TF-IDF + LinearSVC (Class Weight + Tuned)",
        "best_params": gs_cw.best_params_,
        "val_macro_f1": round(float(f1_score(val_df["label_id"], best_cw_cal.predict(val_df["clean_text"]), average="macro")), 4),
        "test_metrics": evaluate_preds(test_df["label_id"], test_p_cw),
        "edge_10_correct": int(sum(p == y for p, y in zip(edge_p_cw, edge_df["expected_label_id"]))),
        "edge_10_accuracy": round(float(accuracy_score(edge_df["expected_label_id"], edge_p_cw)), 4),
        "edge_preds": edge_p_cw.tolist(),
        "edge_confs": [round(float(c), 4) for c in edge_c_cw],
        "train_time_sec": t_cw,
        "avg_inference_latency_ms": lat_cw,
        "model_size_mb": cw_size,
    })

    # 3. SMOTE + GridSearch
    print("[3/4] Melatih TF-IDF + LinearSVC (SMOTE + GridSearchCV)...")
    t0 = time.perf_counter()
    pipe_sm = ImbPipeline([
        ("tfidf", TfidfVectorizer(sublinear_tf=True)),
        ("smote", SMOTE(random_state=SEED)),
        ("clf", LinearSVC(random_state=SEED)),
    ])
    gs_sm = GridSearchCV(
        pipe_sm,
        {"tfidf__ngram_range": [(1, 1), (1, 2)], "clf__C": [0.5, 1.0, 2.0]},
        scoring="f1_macro", cv=cv, n_jobs=-1,
    )
    gs_sm.fit(train_df["clean_text"], train_df["label_id"])
    best_sm = gs_sm.best_estimator_
    t_sm = round(time.perf_counter() - t0, 2)

    test_p_sm = best_sm.predict(test_df["clean_text"])
    edge_p_sm = best_sm.predict(edge_df["clean_text"])
    t_inf0 = time.perf_counter()
    for txt in test_df["clean_text"].tolist()[:50]:
        _ = best_sm.predict([txt])
    lat_sm = round(((time.perf_counter() - t_inf0) / 50) * 1000, 3)

    results.append({
        "model_name": "TF-IDF + LinearSVC (SMOTE + Tuned)",
        "best_params": gs_sm.best_params_,
        "val_macro_f1": round(float(f1_score(val_df["label_id"], best_sm.predict(val_df["clean_text"]), average="macro")), 4),
        "test_metrics": evaluate_preds(test_df["label_id"], test_p_sm),
        "edge_10_correct": int(sum(p == y for p, y in zip(edge_p_sm, edge_df["expected_label_id"]))),
        "edge_10_accuracy": round(float(accuracy_score(edge_df["expected_label_id"], edge_p_sm)), 4),
        "train_time_sec": t_sm,
        "avg_inference_latency_ms": lat_sm,
        "model_size_mb": cw_size,
    })

    # 4. IndoBERT
    indobert_res = train_indobert_sentiment(
        train_df, val_df, test_df, edge_df, models_dir / "sentiment_indobert_best"
    )
    results.append(indobert_res)

    # Export edge cases comparison
    edge_out = edge_df[["id", "review_text", "expected_sentiment"]].copy()
    edge_out["pred_linearsvc_cw"] = [LABELS[p] for p in results[1]["edge_preds"]]
    edge_out["conf_linearsvc_cw"] = results[1]["edge_confs"]
    edge_out["pred_indobert"] = [LABELS[p] for p in indobert_res["edge_preds"]]
    edge_out["conf_indobert"] = indobert_res["edge_confs"]
    edge_out["match_linearsvc_cw"] = edge_out["pred_linearsvc_cw"] == edge_out["expected_sentiment"]
    edge_out["match_indobert"] = edge_out["pred_indobert"] == edge_out["expected_sentiment"]
    edge_out.to_csv(reports_dir / "sentiment_edge_cases_results.csv", index=False)

    summary_clean = [{k: v for k, v in r.items() if k not in ("edge_preds", "edge_confs")} for r in results]
    with (reports_dir / "sentiment_evaluation_summary.json").open("w", encoding="utf-8") as f:
        json.dump(summary_clean, f, indent=2, ensure_ascii=False)

    # Plots
    names_short = ["LinearSVC\n(Baseline)", "LinearSVC\n(ClassWeight)", "LinearSVC\n(SMOTE)", "IndoBERT\n(Weighted)"]
    f1s = [r["test_metrics"]["macro_f1"] for r in results]
    edges = [r["edge_10_accuracy"] for r in results]

    fig, ax = plt.subplots(figsize=(9, 4.6))
    x = np.arange(len(names_short))
    w = 0.36
    b1 = ax.bar(x - w / 2, f1s, w, label="Test Macro F1-Score", color="#1f77b4")
    b2 = ax.bar(x + w / 2, edges, w, label="Akurasi 10 Uji Edge-Case (Negasi/Campuran)", color="#2ca02c")
    ax.set_ylim(0, 1.15)
    ax.set_ylabel("Skor (0.0 – 1.0)")
    ax.set_title("Perbandingan Model Sentimen Ulasan Pasca-Sewa (2 Kelas) — Kos Rindang")
    ax.set_xticks(x)
    ax.set_xticklabels(names_short)
    ax.legend(loc="lower right")
    ax.grid(axis="y", linestyle="--", alpha=0.4)
    for bars in (b1, b2):
        for bar in bars:
            h = bar.get_height()
            ax.annotate(f"{h:.3f}", xy=(bar.get_x() + bar.get_width() / 2, h),
                        xytext=(0, 4), textcoords="offset points", ha="center", fontsize=9, fontweight="bold")
    plt.tight_layout()
    plt.savefig(reports_dir / "sentiment_comparison_f1.png", dpi=160)
    plt.close()

    fig, axes = plt.subplots(1, 2, figsize=(9.5, 4.2))
    for ax, res, title in [
        (axes[0], results[1], "TF-IDF + LinearSVC (Class Weight + Tuned)"),
        (axes[1], indobert_res, "IndoBERT (Weighted CrossEntropy)"),
    ]:
        cm = np.array(res["test_metrics"]["confusion_matrix"])
        sns.heatmap(cm, annot=True, fmt="d", cmap="Greens", xticklabels=LABELS, yticklabels=LABELS, ax=ax)
        ax.set_title(title, fontsize=10, fontweight="bold")
        ax.set_xlabel("Prediksi")
        ax.set_ylabel("Aktual")
    plt.tight_layout()
    plt.savefig(reports_dir / "sentiment_confusion_matrices.png", dpi=160)
    plt.close()

    print("\n=== RINGKASAN EVALUASI SENTIMEN ===")
    for r in summary_clean:
        print(
            f"- {r['model_name']} | Val F1: {r['val_macro_f1']} | "
            f"Test Macro F1: {r['test_metrics']['macro_f1']} | "
            f"Edge 10: {r['edge_10_correct']}/10 ({r['edge_10_accuracy']}) | "
            f"Latency: {r['avg_inference_latency_ms']} ms | Size: {r['model_size_mb']} MB"
        )


if __name__ == "__main__":
    main()
