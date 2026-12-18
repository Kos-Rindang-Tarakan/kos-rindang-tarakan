import re

SLANG_MAP = {
    "kmr": "kamar",
    "brp": "berapa",
    "yg": "yang",
    "ga": "tidak",
    "gak": "tidak",
    "gk": "tidak",
    "ngga": "tidak",
    "nggak": "tidak",
    "bs": "bisa",
    "dgn": "dengan",
    "dg": "dengan",
    "udah": "sudah",
    "udh": "sudah",
    "klo": "kalau",
    "kl": "kalau",
    "sy": "saya",
    "bgt": "banget",
    "dlm": "dalam",
    "tp": "tapi",
    "utk": "untuk",
    "sm": "sama",
    "lg": "lagi",
    "jg": "juga",
    "blm": "belum",
    "skrg": "sekarang",
    "mhn": "mohon",
    "tlg": "tolong",
    "makasih": "terima kasih",
    "mksih": "terima kasih",
}

_SLANG_PATTERN = re.compile(
    r"\b(" + "|".join(re.escape(k) for k in SLANG_MAP.keys()) + r")\b",
    flags=re.IGNORECASE,
)


def preprocess_text(text: str, normalize_slang: bool = True) -> str:
    """Membersihkan teks chat Indonesia secara ringan tanpa merusak konteks angka/kode kamar."""
    if not isinstance(text, str):
        return ""
    cleaned = text.strip().lower()
    # Hapus URL jika ada
    cleaned = re.sub(r"https?://\S+|www\.\S+", " ", cleaned)
    # Pertahankan huruf, angka, tanda baca dasar, dan spasi
    cleaned = re.sub(r"[^a-z0-9\s\?\!\.,/\-]", " ", cleaned)
    # Rapikan tanda baca berulang (mis. ??? -> ?)
    cleaned = re.sub(r"([?!.,])\1+", r"\1", cleaned)
    if normalize_slang:
        cleaned = _SLANG_PATTERN.sub(lambda m: SLANG_MAP[m.group(0).lower()], cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned
