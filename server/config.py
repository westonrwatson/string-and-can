"""Runtime configuration — defaults tuned for a fast, light local pipeline."""

from __future__ import annotations

import os

# fast = Argos/CTranslate2 (~ms per phrase) | quality = Marian transformers (slow on CPU)
TRANSLATOR = os.getenv("TRANSLATOR", "fast").strip().lower()
USE_VAD = os.getenv("USE_VAD", "0").strip().lower() not in ("0", "false", "no")
VOSK_MODEL = os.getenv("VOSK_MODEL", "small").strip().lower()  # small | large

# Off by default — Ollama adds seconds of latency per phrase.
POLISH_ENABLED = os.getenv("POLISH_ENABLED", "0").strip().lower() not in (
    "0",
    "false",
    "no",
)
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "gemma2:2b")

# WebRTC VAD: ~30ms frames; silence frames after speech → period.
VAD_AGGRESSIVENESS = int(os.getenv("VAD_AGGRESSIVENESS", "2"))  # 0–3
VAD_MIN_SILENCE_MS = int(os.getenv("VAD_MIN_SILENCE_MS", "550"))
VAD_FRAME_MS = 30

PAUSE_TIMER_SEC = float(os.getenv("PAUSE_TIMER_SEC", "4.0"))

# How often to translate + push live RU/EN together (seconds).
LIVE_PUSH_INTERVAL = float(os.getenv("LIVE_PUSH_INTERVAL", "0.2"))

OPUS_MODEL_ID = os.getenv("OPUS_MODEL_ID", "Helsinki-NLP/opus-mt-ru-en")
