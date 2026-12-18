"""
Generator Dataset Sintetis Sentimen Ulasan Pasca-Sewa (2 Kelas: Positif/Negatif)
Tim Capstone A26-CS003 (Asah 2026) — Kos Rindang Tarakan (Role: Next-Gen AI Engineer)

Fitur:
- Menghasilkan 800 ulasan pasca-sewa berbahasa Indonesia terkalibrasi data primer
  Kos Rindang Tarakan (Ekonomi/Deluxe/Exclusive + 24 fasilitas).
- Label: 0 = Negatif, 1 = Positif (default sedikit imbalanced 65% Positif / 35% Negatif
  agar penanganan imbalance SMOTE & Class Weight teruji nyata).
- Menyertakan variasi kalimat negasi ("tidak kotor", "kurang dingin") & ulasan campuran
  agar komparasi TF-IDF+LinearSVC vs IndoBERT realistis.
- Stratified split 70/15/15 + 10 kasus uji edge-case (`sentiment_edge_cases_10.csv`, 0 overlap).

Cara pakai:
    python3 training/REVIEW_sentiment_clasification/generate_sentiment_dataset.py
    python3 training/REVIEW_sentiment_clasification/generate_sentiment_dataset.py --balanced
"""

import argparse
import csv
import json
import random
import re
from collections import Counter, defaultdict
from pathlib import Path

LABEL_MAP = {
    "Negatif": 0,
    "Positif": 1,
}

DEFAULT_COUNTS = {
    "Positif": 520,
    "Negatif": 280,
}

BALANCED_COUNTS = {
    "Positif": 400,
    "Negatif": 400,
}

ROOM_TYPES = ["Ekonomi", "Deluxe", "Exclusive"]

POS_ASPECTS = [
    "AC dingin banget",
    "WiFi kencang dan stabil buat WFH",
    "kamar mandi dalam bersih dan air lancar",
    "lingkungan kos asri dan tenang buat istirahat",
    "parkiran luas dan aman karena ada CCTV 24 jam",
    "admin sangat ramah dan responsif kalau ada kendala",
    "spring bed empuk dan lemari masih bagus",
    "dapur mini dan kulkas 2 pintu berfungsi dengan baik",
    "Smart TV dan TV kabel lancar tanpa gangguan",
    "balkon belakang adem buat santai sore",
    "listrik dan air gratis sangat membantu menghemat biaya",
    "lokasi strategis dekat tempat kerja di Tarakan",
    "harga sewa sebanding banget dengan fasilitas yang didapat",
    "kebersihan dapur umum dan lorong selalu terjaga",
]

NEG_ASPECTS = [
    "AC di kamar kurang dingin dan sempat bocor",
    "koneksi WiFi sering lemot dan putus nyambung saat kerja",
    "air di kamar mandi beberapa kali mati di pagi hari",
    "kamar mandi umum kadang kotor dan bau",
    "dapur umum berantakan dan tempat sampah telat diangkut",
    "respon perbaikan fasilitas agak lambat saat dilaporkan",
    "parkiran motor agak sempit kalau malam penuh",
    "dinding kamar kurang kedap suara jadi agak berisik",
    "kulkas dan beberapa stopkontak sempat bermasalah",
    "kunci pintu kamar seret dan engsel lemari agak longgar",
    "harga terasa agak mahal untuk fasilitas yang tersedia",
    "kipas angin berisik dan kamar terasa pengap siang hari",
    "lampu area parkiran kadang mati saat malam",
    "saluran pembuangan air kamar mandi sering mampet",
]

DURATION_PHRASES = [
    "Selama 3 bulan ngekos di sini",
    "Setelah tinggal 6 bulan di Kos Rindang",
    "Pengalaman 1 tahun sewa kamar di sini",
    "Baru selesai masa sewa 4 bulan",
    "Selama menginap di tipe {room}",
    "Dari awal masuk sampai selesai sewa",
]

OPENERS_POS = [
    "Sangat puas tinggal di Kos Rindang Tarakan.",
    "Rekomendasi banget buat pekerja kantoran di Tarakan.",
    "Secara keseluruhan pengalaman ngekos di sini memuaskan.",
    "Betah banget selama sewa kamar tipe {room}.",
    "Pelayanan dan fasilitasnya oke punya.",
    "",
]

OPENERS_NEG = [
    "Cukup kecewa selama tinggal di Kos Rindang.",
    "Menurut saya masih banyak yang perlu diperbaiki di kos ini.",
    "Pengalaman sewa kamar tipe {room} kurang memuaskan.",
    "Sayang sekali kualitas fasilitasnya tidak sesuai ekspektasi.",
    "Kurang nyaman untuk ditinggali jangka panjang.",
    "",
]

CLOSERS_POS = [
    "Kalau balik ke Tarakan pasti mau sewa di sini lagi.",
    "Terima kasih untuk pengelola Kos Rindang!",
    "Layak dapat rating tinggi.",
    "Tidak menyesal sama sekali pilih kos ini.",
    "",
]

CLOSERS_NEG = [
    "Semoga ke depannya pengelola lebih memperhatikan perawatan fasilitas.",
    "Tolong segera dibenahi agar penghuni berikutnya lebih nyaman.",
    "Dengan harga segitu seharusnya kualitasnya bisa lebih baik.",
    "Saya memutuskan pindah karena kendala ini berulang.",
    "",
]

# 10 ulasan edge-case (negasi & sentimen campuran) untuk menguji daya paham konteks
# Dijamin 0 overlap dengan train/val/test.
EDGE_CASES_10 = [
    ("Negatif", "Lokasi memang dekat kantor dan admin ramah, tapi AC kamar bocor terus dan WiFi mati total seminggu bikin tidak betah."),
    ("Positif", "Kamarnya tidak kotor sama sekali, tidak berisik, dan tidak pernah ada masalah air selama saya tinggal di sini."),
    ("Negatif", "Awalnya terlihat bagus di foto, namun kenyataannya air sering mati dan kamar mandi kurang terawat."),
    ("Positif", "Meski sempat khawatir soal parkiran, ternyata parkiran aman ada CCTV 24 jam dan kamarnya sangat nyaman."),
    ("Negatif", "Bukan bermaksud menjelekkan, tapi kipas angin rusak dan dapur umum jorok membuat saya kecewa."),
    ("Positif", "Harga Rp1,25 juta untuk Deluxe tidak terasa mahal karena AC dingin, WiFi ngebut, dan WC dalam bersih."),
    ("Negatif", "Tidak direkomendasikan untuk WFH karena jaringan WiFi sangat lambat dan sering terputus."),
    ("Positif", "Tidak ada keluhan berarti selama 6 bulan, lingkungan asri dan sangat cocok untuk istirahat sepulang kerja."),
    ("Negatif", "Sayang sekali fasilitas Smart TV dan kulkas di kamar Exclusive kurang terawat padahal sewanya paling mahal."),
    ("Positif", "Pelayanan admin tidak pernah mengecewakan, setiap ada kendala kecil langsung ditangani dengan cepat."),
]


def add_casual_variation(text: str, rng: random.Random) -> str:
    replacements = [
        (r"\bbanget\b", "bgt"),
        (r"\btidak\b", "ga"),
        (r"\byang\b", "yg"),
        (r"\bdengan\b", "dgn"),
        (r"\bsangat\b", "sgt"),
        (r"\bkamar\b", "kmr"),
        (r"\buntuk\b", "buat"),
    ]
    out = text
    if rng.random() < 0.30:
        pat, rep = rng.choice(replacements)
        out = re.sub(pat, rep, out, count=1, flags=re.IGNORECASE)
    if rng.random() < 0.15:
        out = out.lower()
    return re.sub(r"\s+", " ", out).strip()


def generate_positive(rng: random.Random) -> tuple[str, str]:
    room = rng.choice(ROOM_TYPES)
    a1, a2 = rng.sample(POS_ASPECTS, 2)
    dur = rng.choice(DURATION_PHRASES).format(room=room)
    opener = rng.choice(OPENERS_POS).format(room=room)
    closer = rng.choice(CLOSERS_POS)

    mode = rng.random()
    if mode < 0.55:
        text = f"{opener} {dur}, {a1} dan {a2}. {closer}"
    elif mode < 0.80:
        text = f"Kamar tipe {room} nyaman sekali, {a1}, selain itu {a2}. {closer}"
    else:
        # Variasi negasi positif (menghindari bias kata "tidak" = selalu negatif)
        text = f"{dur}, tidak ada kendala berarti. {a1.capitalize()} dan {a2}, jadi tidak kecewa pilih tipe {room}."
    return add_casual_variation(text, rng), room


def generate_negative(rng: random.Random) -> tuple[str, str]:
    room = rng.choice(ROOM_TYPES)
    n1, n2 = rng.sample(NEG_ASPECTS, 2)
    p1 = rng.choice(POS_ASPECTS)
    dur = rng.choice(DURATION_PHRASES).format(room=room)
    opener = rng.choice(OPENERS_NEG).format(room=room)
    closer = rng.choice(CLOSERS_NEG)

    mode = rng.random()
    if mode < 0.55:
        text = f"{opener} {dur}, {n1} ditambah lagi {n2}. {closer}"
    elif mode < 0.80:
        text = f"Di kamar {room} kemarin {n1}, lalu {n2}. {closer}"
    else:
        # Variasi campuran dominan negatif (uji ketahanan terhadap kata positif)
        text = f"Walaupun {p1}, tapi {n1} dan {n2} bikin pengalaman ngekos kurang nyaman. {closer}"
    return add_casual_variation(text, rng), room


def generate_dataset(counts: dict[str, int], seed: int) -> list[dict]:
    rng = random.Random(seed)
    edge_norm = {re.sub(r"\s+", " ", t.lower().strip()) for _, t in EDGE_CASES_10}
    seen = set(edge_norm)
    rows = []

    for sentiment, target_n in counts.items():
        gen_fn = generate_positive if sentiment == "Positif" else generate_negative
        collected = 0
        attempts = 0
        while collected < target_n and attempts < target_n * 30:
            attempts += 1
            text, room = gen_fn(rng)
            norm = re.sub(r"\s+", " ", text.lower().strip())
            if norm in seen:
                continue
            seen.add(norm)
            rows.append({
                "review_text": text,
                "sentiment": sentiment,
                "label_id": LABEL_MAP[sentiment],
                "room_type": room,
                "source_tag": "[DATA_DUMMY]",
                "is_synthetic": True,
            })
            collected += 1

    rng.shuffle(rows)
    for idx, r in enumerate(rows, start=1):
        r["id"] = f"REV_{idx:04d}"
    return rows


def stratified_split(rows: list[dict], seed: int, train_ratio=0.70, val_ratio=0.15):
    rng = random.Random(seed)
    by_label = defaultdict(list)
    for r in rows:
        by_label[r["sentiment"]].append(r)

    train, val, test = [], [], []
    for _, items in by_label.items():
        rng.shuffle(items)
        n = len(items)
        n_train = int(round(n * train_ratio))
        n_val = int(round(n * val_ratio))
        train.extend(items[:n_train])
        val.extend(items[n_train:n_train + n_val])
        test.extend(items[n_train + n_val:])

    rng.shuffle(train)
    rng.shuffle(val)
    rng.shuffle(test)
    return train, val, test


def save_csv(path: Path, rows: list[dict], fieldnames: list[str]):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def main():
    parser = argparse.ArgumentParser(description="Generator dataset sintetis sentimen ulasan pasca-sewa Kos Rindang")
    parser.add_argument("--out-dir", type=str, default=str(Path(__file__).resolve().parent / "data" / "sentiment"), help="Folder output CSV & JSON")
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--balanced", action="store_true", help="Gunakan distribusi seimbang 50/50")
    args = parser.parse_args()

    out_dir = Path(args.out_dir)
    counts = BALANCED_COUNTS if args.balanced else DEFAULT_COUNTS
    rows = generate_dataset(counts, seed=args.seed)
    train, val, test = stratified_split(rows, seed=args.seed)

    fields = ["id", "review_text", "sentiment", "label_id", "room_type", "source_tag", "is_synthetic"]
    save_csv(out_dir / "sentiment_dataset_full.csv", rows, fields)
    save_csv(out_dir / "train.csv", train, fields)
    save_csv(out_dir / "val.csv", val, fields)
    save_csv(out_dir / "test.csv", test, fields)

    edge_rows = [
        {
            "id": f"EDGE_{i:02d}",
            "review_text": text,
            "expected_sentiment": sent,
            "expected_label_id": LABEL_MAP[sent],
            "source_tag": "[DATA_DUMMY]",
        }
        for i, (sent, text) in enumerate(EDGE_CASES_10, start=1)
    ]
    save_csv(
        out_dir / "sentiment_edge_cases_10.csv",
        edge_rows,
        ["id", "review_text", "expected_sentiment", "expected_label_id", "source_tag"],
    )

    with (out_dir / "label_mapping.json").open("w", encoding="utf-8") as f:
        json.dump(
            {
                "label2id": LABEL_MAP,
                "id2label": {str(v): k for k, v in LABEL_MAP.items()},
                "source_tag": "[DATA_DUMMY]",
                "split_ratio": {"train": 0.70, "val": 0.15, "test": 0.15},
                "total_samples": len(rows),
                "class_distribution": dict(Counter(r["sentiment"] for r in rows)),
            },
            f,
            indent=2,
            ensure_ascii=False,
        )

    print(f"Selesai! Total sampel sentimen: {len(rows)}")
    print(f"Split -> train: {len(train)}, val: {len(val)}, test: {len(test)}")
    print("Distribusi:", dict(Counter(r["sentiment"] for r in rows)))
    print(f"Output tersimpan di: {out_dir.resolve()}")


if __name__ == "__main__":
    main()
