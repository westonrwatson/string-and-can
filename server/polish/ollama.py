"""Polish English via local Ollama (Gemma, Llama, etc.)."""

from __future__ import annotations

import logging

import httpx

from config import OLLAMA_BASE_URL, OLLAMA_MODEL

logger = logging.getLogger(__name__)

_SYSTEM = (
    "You improve live speech-to-text English translations from Russian. "
    "Fix grammar and wording while keeping the same meaning. "
    "Return only the improved English text — no quotes, labels, or commentary."
)


def check_ollama_available() -> bool:
    try:
        with httpx.Client(timeout=2.0) as client:
            r = client.get(f"{OLLAMA_BASE_URL}/api/tags")
            return r.status_code == 200
    except Exception:
        return False


def polish_english(text: str) -> str:
    text = " ".join(text.split())
    if not text:
        return ""

    payload = {
        "model": OLLAMA_MODEL,
        "messages": [
            {"role": "system", "content": _SYSTEM},
            {
                "role": "user",
                "content": (
                    "Improve this English translation. Preserve proper nouns and "
                    f"existing sentence boundaries.\n\n{text}"
                ),
            },
        ],
        "stream": False,
        "options": {"temperature": 0.15, "num_predict": 512},
    }

    with httpx.Client(timeout=90.0) as client:
        r = client.post(f"{OLLAMA_BASE_URL}/api/chat", json=payload)
        r.raise_for_status()
        data = r.json()

    content = (data.get("message") or {}).get("content", "").strip()
    if not content:
        return text
    return content
