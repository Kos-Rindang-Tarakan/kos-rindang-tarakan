# syntax=docker/dockerfile:1
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_NO_CACHE=1 \
    HF_HOME=/home/app/.cache/huggingface \
    ANONYMIZED_TELEMETRY=False

RUN useradd --create-home --uid 1000 app \
 && mkdir /app && chown app:app /app
WORKDIR /app

# CPU-only torch first; otherwise PyPI resolves the multi-GB CUDA build
COPY requirements.txt .
RUN --mount=from=ghcr.io/astral-sh/uv:0.13.15,source=/uv,target=/bin/uv \
    uv pip install --system torch==2.15.0 --index-url https://download.pytorch.org/whl/cpu \
 && uv pip install --system -r requirements.txt

# Bake Hugging Face models into the image so the container starts offline
USER app
RUN python -c "\
from sentence_transformers import SentenceTransformer; \
from transformers import AutoModelForSequenceClassification, AutoTokenizer; \
SentenceTransformer('sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2'); \
AutoTokenizer.from_pretrained('mcqeems/kos-rindang-indobert-intent'); \
AutoModelForSequenceClassification.from_pretrained('mcqeems/kos-rindang-indobert-intent')"
ENV HF_HUB_OFFLINE=1

COPY app/ app/
COPY data/ data/
COPY models/ models/

EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=120s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/v1/ai/health', timeout=4)" || exit 1

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
