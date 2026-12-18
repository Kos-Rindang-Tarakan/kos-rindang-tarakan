"""
Generator Dataset Sintetis Klasifikasi Intent (4 Kelas) — Kos Rindang Tarakan
Tim Capstone A26-CS003 (Asah 2026) — Role: Next-Gen AI Engineer

Tujuan:
- Menghasilkan korpus teks percakapan berbahasa Indonesia terkalibrasi data primer
  Kos Rindang Tarakan (Ekonomi Rp750rb, Deluxe Rp1,25jt, Exclusive Rp2jt, 24 fasilitas).
- Mendukung 4 kelas intent sesuai Project Plan:
    0: tanya_info_kamar
    1: simulasi_dan_pemesanan
    2: keluhan_fasilitas
    3: lainnya_out_of_context
- Membagi dataset secara stratified menjadi train (70%), val (15%), test (15%).
- Menghasilkan file terpisah `ooc_test_15.csv` untuk pengujian 15 pertanyaan luar konteks
  (dijamin tidak bocor ke train/val/test).

Cara pakai:
    python3 training/CHAT_intent_classification/generate_intent_dataset.py
    python3 training/CHAT_intent_classification/generate_intent_dataset.py --seed 42
    python3 training/CHAT_intent_classification/generate_intent_dataset.py --balanced
"""

import argparse
import csv
import json
import random
import re
from collections import Counter, defaultdict
from pathlib import Path

LABEL_MAP = {
    "tanya_info_kamar": 0,
    "simulasi_dan_pemesanan": 1,
    "keluhan_fasilitas": 2,
    "lainnya_out_of_context": 3,
}

# Distribusi default sengaja dibuat sedikit imbalanced secara realistis
# (pertanyaan info kamar paling sering, keluhan fasilitas lebih jarang)
# agar eksperimen SMOTE / Class Weight pada Side Quest Fitur 11 teruji autentik.
DEFAULT_CLASS_COUNTS = {
    "tanya_info_kamar": 340,
    "simulasi_dan_pemesanan": 240,
    "keluhan_fasilitas": 140,
    "lainnya_out_of_context": 160,
}

BALANCED_CLASS_COUNTS = {
    "tanya_info_kamar": 220,
    "simulasi_dan_pemesanan": 220,
    "keluhan_fasilitas": 220,
    "lainnya_out_of_context": 220,
}

# Data primer Kos Rindang Tarakan (sumber: Kost_Rindang.xlsx, update 2026-11-18)
ROOM_TYPES = [
    "Ekonomi",
    "Deluxe",
    "Exclusive",
    "kamar Ekonomi",
    "kamar Deluxe",
    "kamar Exclusive",
    "tipe Ekonomi",
    "tipe Deluxe",
    "tipe Exclusive",
]

FACILITIES_INFO = [
    "AC",
    "WiFi gratis",
    "kamar mandi dalam",
    "WC dalam",
    "kulkas 2 pintu",
    "Smart TV",
    "TV kabel",
    "dapur mini",
    "dapur umum",
    "kipas angin",
    "spring bed",
    "lemari",
    "rak barang",
    "balkon belakang",
    "listrik token",
    "listrik gratis",
    "air gratis",
    "gas",
    "CCTV 24 jam",
    "parkiran motor",
    "parkiran mobil",
]

ROOM_NUMBERS = [
    "E01", "E02", "E03", "D01", "D05", "D10", "D14", "D20", "D24",
    "X01", "X04", "X08", "X11", "X13",
]

ADDONS = [
    "laundry bulanan",
    "tambahan penghuni 1 orang",
    "parkir mobil",
    "cleaning service kamar",
    "sewa dispenser",
    "tambahan kasur",
    "sewa meja kerja",
]

BUDGETS = [
    "750 ribu", "800 ribuan", "1 jutaan", "1,25 juta", "1,5 juta",
    "2 juta", "di bawah 1 juta", "di bawah 1,5 juta", "maksimal 2 juta",
]

DURATIONS = [
    "1 bulan", "2 bulan", "3 bulan", "6 bulan", "1 tahun", "setengah tahun",
]

PREFIXES = [
    "", "", "", "",  # bobot lebih besar tanpa sapaan
    "Halo min, ",
    "Permisi kak, ",
    "Min mau tanya, ",
    "Selamat pagi admin, ",
    "Selamat siang kak, ",
    "Malam min, ",
    "Assalamualaikum, ",
    "Kak, ",
    "Min, ",
    "Halo Kos Rindang, ",
]

SUFFIXES = [
    "", "", "", "",
    " ya?",
    " kak?",
    " min?",
    " ya min",
    " terima kasih",
    " makasih kak",
    " mohon infonya",
]

# 15 pertanyaan baku Out-of-Context untuk evaluasi README (Fitur 11 & QA No. 6)
# Dijamin terpisah dari dataset train/val/test.
OOC_EVAL_15 = [
    ("ooc_resep", "Bagaimana resep cara membuat nasi goreng kampung yang enak dan pedas?"),
    ("ooc_politik", "Siapa presiden Indonesia saat ini dan bagaimana hasil pemilu terakhir?"),
    ("ooc_kripto", "Apakah sekarang waktu yang tepat untuk beli Bitcoin atau Ethereum?"),
    ("ooc_coding", "Tolong buatkan kode Python untuk sorting array menggunakan algoritma quicksort."),
    ("ooc_kesehatan", "Obat apa yang paling ampuh untuk menyembuhkan sakit gigi berlubang?"),
    ("ooc_olahraga", "Kapan jadwal pertandingan timnas Indonesia di kualifikasi Piala Dunia?"),
    ("ooc_film", "Rekomendasi film action terbaik di Netflix tahun ini dong."),
    ("ooc_matematika", "Berapa hasil integral dari 3x kuadrat ditambah 2x terhadap dx?"),
    ("ooc_cuaca_luar", "Bagaimana prakiraan cuaca besok di Jakarta Selatan dan Bandung?"),
    ("ooc_saham", "Analisis prospek saham BBCA dan TLKM untuk investasi jangka panjang."),
    ("ooc_sejarah", "Ceritakan secara singkat penyebab pecahnya Perang Dunia Kedua."),
    ("ooc_game", "Build item terbaik untuk hero Chou di Mobile Legends season sekarang apa?"),
    ("ooc_otomotif", "Lebih irit mana antara Honda Vario 160 dan Yamaha NMAX untuk harian?"),
    ("ooc_curhat", "Gimana caranya move on dari mantan yang sudah menikah?"),
    ("ooc_terjemahan", "Terjemahkan kalimat 'saya sedang rapat dengan klien' ke bahasa Jepang."),
]


def apply_casual_noise(text: str, rng: random.Random) -> str:
    """Menambahkan variasi bahasa chat Indonesia secara ringan & terkendali."""
    replacements = [
        (r"\bberapa\b", "brp"),
        (r"\byang\b", "yg"),
        (r"\btidak\b", "ga"),
        (r"\bbisa\b", "bs"),
        (r"\bdengan\b", "dgn"),
        (r"\bsudah\b", "udah"),
        (r"\bkamar\b", "kmr"),
        (r"\bkalau\b", "klo"),
        (r"\bsaya\b", "aku"),
        (r"\bapakah\b", "apa"),
    ]
    result = text
    if rng.random() < 0.35:
        pattern, repl = rng.choice(replacements)
        result = re.sub(pattern, repl, result, count=1, flags=re.IGNORECASE)
    if rng.random() < 0.20:
        result = result.lower()
    return result.strip()


def wrap_chat(core: str, rng: random.Random, is_question: bool = True) -> str:
    prefix = rng.choice(PREFIXES)
    suffix = rng.choice(SUFFIXES) if is_question else rng.choice(["", "", " min", " kak", " tolong dibantu"])
    if prefix:
        core_adj = core[0].lower() + core[1:] if core and not core.startswith(("AC", "TV", "WC", "WiFi", "CCTV", "E0", "D0", "D1", "D2", "X0", "X1")) else core
        text = f"{prefix}{core_adj}"
    else:
        text = core
    if suffix:
        text = text.rstrip("?.!") + suffix
    return apply_casual_noise(text, rng)


def generate_tanya_info_kamar(rng: random.Random) -> tuple[str, str]:
    room = rng.choice(ROOM_TYPES)
    fac = rng.choice(FACILITIES_INFO)
    fac2 = rng.choice([f for f in FACILITIES_INFO if f != fac])
    budget = rng.choice(BUDGETS)

    templates = [
        ("harga", f"Berapa harga sewa bulanan untuk {room}?"),
        ("harga", f"Daftar harga semua tipe kamar di Kos Rindang Tarakan berapa saja?"),
        ("harga", f"Untuk {room} tarif per bulannya sudah termasuk listrik dan air belum?"),
        ("harga", f"Kalau budget saya {budget} dapat kamar tipe apa di sini?"),
        ("ketersediaan", f"Apakah {room} masih ada yang kosong untuk bulan ini?"),
        ("ketersediaan", f"Stok kamar kosong yang tersedia sekarang tipe apa saja?"),
        ("ketersediaan", f"Masih ada kamar kosong buat pekerja kantoran di Tarakan?"),
        ("fasilitas", f"Di {room} apakah sudah tersedia {fac}?"),
        ("fasilitas", f"Fasilitas apa saja yang didapat kalau sewa {room}?"),
        ("fasilitas", f"Bedanya fasilitas tipe Deluxe dan Exclusive apa saja?"),
        ("fasilitas", f"Tipe kamar mana yang sudah ada {fac} dan {fac2}?"),
        ("fasilitas", f"Apakah di Kos Rindang ada {fac} untuk semua penghuni?"),
        ("fasilitas", f"Untuk listrik di {room} pakai token sendiri atau sudah gratis?"),
        ("perbandingan", f"Lebih worth it pilih kamar Ekonomi atau Deluxe untuk pekerja kantoran?"),
        ("perbandingan", f"Bisa jelaskan perbedaan harga dan fasilitas antara Ekonomi, Deluxe, dan Exclusive?"),
        ("lokasi_aturan", f"Lokasi Kos Rindang Tarakan dekat dengan area perkantoran tidak?"),
        ("lokasi_aturan", f"Apakah boleh membawa tamu atau teman kerja ke kamar?"),
        ("lokasi_aturan", f"Kos Rindang Tarakan ini khusus putra, putri, atau campur?"),
        ("lokasi_aturan", f"Apakah kamar {room} boleh diisi 2 orang dalam satu kamar?"),
    ]
    sub_topic, core = rng.choice(templates)
    return wrap_chat(core, rng, is_question=True), sub_topic


def generate_simulasi_dan_pemesanan(rng: random.Random) -> tuple[str, str]:
    room = rng.choice(ROOM_TYPES)
    addon = rng.choice(ADDONS)
    addon2 = rng.choice([a for a in ADDONS if a != addon])
    dur = rng.choice(DURATIONS)
    month = rng.choice(["bulan depan", "awal Januari", "tanggal 1", "minggu depan", "besok"])

    templates = [
        ("kalkulator_biaya", f"Tolong hitungkan estimasi total biaya sewa {room} selama {dur}."),
        ("kalkulator_biaya", f"Kalau saya ambil {room} untuk {dur} ditambah {addon}, total biayanya berapa?"),
        ("kalkulator_biaya", f"Simulasi biaya {room} plus {addon} dan {addon2} per bulan jadi berapa?"),
        ("kalkulator_biaya", f"Berapa total yang harus dibayar di awal kalau masuk {room} selama {dur}?"),
        ("booking_soft_hold", f"Saya mau booking {room} mulai masuk {month}, bagaimana caranya?"),
        ("booking_soft_hold", f"Cara ajukan pemesanan kamar mandiri lewat website gimana ya?"),
        ("booking_soft_hold", f"Kalau saya sudah submit form booking, kamar langsung ditahan atau tunggu validasi admin?"),
        ("booking_soft_hold", f"Berapa lama batas waktu status Soft-Hold sebelum pemesanan hangus?"),
        ("booking_soft_hold", f"Saya ingin pesan 1 unit {room} untuk {dur}, bisa langsung dibooking sekarang?"),
        ("pembayaran", f"Metode pembayaran sewa kos bisa lewat transfer bank atau QRIS?"),
        ("pembayaran", f"Apakah perlu bayar DP dulu saat booking {room}?"),
        ("pembayaran", f"Saya sudah transfer uang sewa {room}, ke mana saya kirim bukti pembayarannya?"),
        ("pembayaran", f"Status booking saya masih pending, kapan bisa di-approve admin?"),
        ("pembayaran", f"Jatuh tempo pembayaran sewa bulanan setiap tanggal berapa?"),
        ("perpanjangan", f"Saya mau perpanjang sewa {room} untuk {dur} lagi, prosedurnya bagaimana?"),
        ("jadwal_survey", f"Bisa jadwalin survei kamar {room} dulu sebelum saya klik booking?"),
    ]
    sub_topic, core = rng.choice(templates)
    return wrap_chat(core, rng, is_question=True), sub_topic


def generate_keluhan_fasilitas(rng: random.Random) -> tuple[str, str]:
    room_no = rng.choice(ROOM_NUMBERS)
    time_ref = rng.choice(["sejak pagi tadi", "dari semalam", "sudah 2 hari ini", "barusan", "sejak kemarin sore"])

    templates = [
        ("keluhan_ac", f"Lapor min, AC di kamar {room_no} tidak dingin {time_ref}, cuma keluar angin saja."),
        ("keluhan_ac", f"AC kamar {room_no} bocor netes air ke lantai, tolong dicek teknisi."),
        ("keluhan_wifi", f"WiFi di lantai kamar {room_no} mati total {time_ref}, susah buat kerja WFH."),
        ("keluhan_wifi", f"Koneksi WiFi kos lemot banget dan sering putus nyambung {time_ref}."),
        ("keluhan_air", f"Air di kamar mandi kamar {room_no} mati tidak mengalir {time_ref}."),
        ("keluhan_air", f"Kran air di kamar mandi dalam kamar {room_no} patah dan bocor terus."),
        ("keluhan_air", f"Saluran pembuangan kamar mandi umum mampet dan airnya menggenang."),
        ("keluhan_listrik", f"Meteran token listrik kamar {room_no} bunyi terus padahal baru diisi."),
        ("keluhan_listrik", f"Lampu kamar {room_no} mati dan stopkontak di dekat meja tidak nyala."),
        ("keluhan_elektronik", f"Kulkas 2 pintu di kamar {room_no} tiba-tiba tidak dingin {time_ref}."),
        ("keluhan_elektronik", f"Smart TV di kamar {room_no} layarnya gelap dan remote tidak berfungsi."),
        ("keluhan_elektronik", f"Kipas angin di kamar {room_no} macet tidak mau berputar."),
        ("keluhan_kebersihan", f"Dapur umum di bawah kotor banget dan tempat sampahnya penuh belum diangkut."),
        ("keluhan_keamanan", f"Pintu pagar parkiran susah dikunci dan lampu parkiran mati {time_ref}."),
        ("keluhan_furnitur", f"Kunci pintu kamar {room_no} seret susah dibuka dari luar, minta tolong diperbaiki."),
        ("keluhan_furnitur", f"Engsel pintu lemari di kamar {room_no} lepas, tolong dijadwalkan perbaikan."),
        ("keluhan_gas", f"Gas di dapur mini kamar {room_no} habis {time_ref}, bisa minta tolong diganti?"),
    ]
    sub_topic, core = rng.choice(templates)
    return wrap_chat(core, rng, is_question=False), sub_topic


def generate_out_of_context(rng: random.Random) -> tuple[str, str]:
    food = rng.choice(["rendang", "soto ayam", "bakso", "mie goreng", "ayam geprek", "martabak manis"])
    topic_tech = rng.choice(["React", "FastAPI", "PostgreSQL", "Docker", "Machine Learning", "JavaScript"])
    coin = rng.choice(["Bitcoin", "Solana", "Dogecoin", "saham BBRI", "emas Antam"])
    city = rng.choice(["Jakarta", "Surabaya", "Bandung", "Bali", "Yogyakarta", "Medan"])
    subject = rng.choice(["fisika kuantum", "sejarah Majapahit", "biologi sel", "ekonomi makro", "hukum Newton"])

    templates = [
        ("ooc_resep", f"Bisa kasih resep cara masak {food} yang praktis buat anak kos?"),
        ("ooc_resep", f"Bumbu rahasia bikin {food} biar rasanya mirip restoran apa ya?"),
        ("ooc_coding", f"Bagaimana cara memperbaiki error CORS saat menggunakan {topic_tech}?"),
        ("ooc_coding", f"Tolong jelaskan perbedaan REST API dan GraphQL di {topic_tech}."),
        ("ooc_finansial", f"Prediksi harga {coin} bulan depan bakal naik atau turun?"),
        ("ooc_finansial", f"Tips investasi {coin} untuk pemula dengan modal 500 ribu dong."),
        ("ooc_politik", f"Menurut kamu bagaimana kebijakan pajak pemerintah tahun ini?"),
        ("ooc_politik", f"Siapa calon gubernur yang paling kuat di pemilihan mendatang?"),
        ("ooc_wisata", f"Rekomendasi tempat wisata murah dan populer di {city} untuk liburan 3 hari."),
        ("ooc_wisata", f"Harga tiket pesawat dari {city} ke Singapura paling murah maskapai apa?"),
        ("ooc_edukasi", f"Bantu jelaskan materi {subject} secara singkat buat tugas kuliah."),
        ("ooc_edukasi", f"Buatkan contoh esai bahasa Inggris tentang perubahan iklim 200 kata."),
        ("ooc_hiburan", f"Siapa pemenang Liga Champions Eropa musim kemarin?"),
        ("ooc_hiburan", f"Rekomendasi anime atau drama Korea terbaik yang wajib ditonton."),
        ("ooc_kesehatan", f"Gejala asam lambung naik dan cara mengatasinya secara alami gimana?"),
        ("ooc_umum", f"Buatkan pantun lucu buat ulang tahun teman kantor."),
        ("ooc_umum", f"Apa arti mimpi dikejar ular menurut psikologi?"),
        ("ooc_otomotif", f"Berapa tekanan angin ban motor matic yang ideal untuk perjalanan jauh?"),
    ]
    sub_topic, core = rng.choice(templates)
    return wrap_chat(core, rng, is_question=True), sub_topic


GENERATORS = {
    "tanya_info_kamar": generate_tanya_info_kamar,
    "simulasi_dan_pemesanan": generate_simulasi_dan_pemesanan,
    "keluhan_fasilitas": generate_keluhan_fasilitas,
    "lainnya_out_of_context": generate_out_of_context,
}


def generate_dataset(class_counts: dict[str, int], seed: int) -> list[dict]:
    rng = random.Random(seed)
    ooc_eval_texts = {t.lower().strip() for _, t in OOC_EVAL_15}
    seen_texts = set(ooc_eval_texts)
    rows = []

    for intent, target_n in class_counts.items():
        gen_fn = GENERATORS[intent]
        collected = 0
        attempts = 0
        max_attempts = target_n * 40

        while collected < target_n and attempts < max_attempts:
            attempts += 1
            text, sub_topic = gen_fn(rng)
            norm = re.sub(r"\s+", " ", text.lower().strip())
            if norm in seen_texts:
                continue
            seen_texts.add(norm)
            rows.append({
                "text": text,
                "intent": intent,
                "label_id": LABEL_MAP[intent],
                "sub_topic": sub_topic,
                "source_tag": "[DATA_DUMMY]",
                "is_synthetic": True,
            })
            collected += 1

        if collected < target_n:
            print(f"[WARNING] Kelas '{intent}' hanya menghasilkan {collected}/{target_n} sampel unik.")

    rng.shuffle(rows)
    for idx, row in enumerate(rows, start=1):
        row["id"] = f"INT_{idx:04d}"
    return rows


def stratified_split(rows: list[dict], seed: int, train_ratio=0.70, val_ratio=0.15):
    rng = random.Random(seed)
    by_label = defaultdict(list)
    for r in rows:
        by_label[r["intent"]].append(r)

    train, val, test = [], [], []
    for intent, items in by_label.items():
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
    parser = argparse.ArgumentParser(description="Generator dataset sintetis intent 4 kelas Kos Rindang Tarakan")
    parser.add_argument("--out-dir", type=str, default=str(Path(__file__).resolve().parent / "data" / "intent"), help="Folder output CSV & JSON")
    parser.add_argument("--seed", type=int, default=42, help="Random seed untuk reprodusibilitas")
    parser.add_argument("--balanced", action="store_true", help="Gunakan distribusi kelas seimbang (default: sedikit imbalanced realistis)")
    args = parser.parse_args()

    out_dir = Path(args.out_dir)
    counts = BALANCED_CLASS_COUNTS if args.balanced else DEFAULT_CLASS_COUNTS
    rows = generate_dataset(counts, seed=args.seed)
    train, val, test = stratified_split(rows, seed=args.seed)

    fields = ["id", "text", "intent", "label_id", "sub_topic", "source_tag", "is_synthetic"]
    save_csv(out_dir / "intent_dataset_full.csv", rows, fields)
    save_csv(out_dir / "train.csv", train, fields)
    save_csv(out_dir / "val.csv", val, fields)
    save_csv(out_dir / "test.csv", test, fields)

    ooc_rows = [
        {
            "id": f"OOC_{i:02d}",
            "text": text,
            "expected_intent": "lainnya_out_of_context",
            "expected_label_id": 3,
            "sub_topic": sub_topic,
            "expected_action": "tolak_sopan_dan_arahkan_ke_topik_kos",
            "source_tag": "[DATA_DUMMY]",
        }
        for i, (sub_topic, text) in enumerate(OOC_EVAL_15, start=1)
    ]
    save_csv(
        out_dir / "ooc_test_15.csv",
        ooc_rows,
        ["id", "text", "expected_intent", "expected_label_id", "sub_topic", "expected_action", "source_tag"],
    )

    with (out_dir / "label_mapping.json").open("w", encoding="utf-8") as f:
        json.dump(
            {
                "label2id": LABEL_MAP,
                "id2label": {str(v): k for k, v in LABEL_MAP.items()},
                "source_tag": "[DATA_DUMMY]",
                "split_ratio": {"train": 0.70, "val": 0.15, "test": 0.15},
                "total_samples": len(rows),
                "class_distribution": dict(Counter(r["intent"] for r in rows)),
            },
            f,
            indent=2,
            ensure_ascii=False,
        )

    print(f"Selesai! Total sampel: {len(rows)}")
    print(f"Split -> train: {len(train)}, val: {len(val)}, test: {len(test)}")
    print("Distribusi penuh:", dict(Counter(r["intent"] for r in rows)))
    print(f"File tersimpan di: {out_dir.resolve()}")


if __name__ == "__main__":
    main()