"""English display text from Russian STT + machine translation."""

from __future__ import annotations

import re

from translate import translate_ru_en

CYRILLIC = re.compile(r"[\u0400-\u04FF\u0500-\u052F]+")
ENGLISH_TOKEN = re.compile(r"[A-Za-z][A-Za-z0-9''-]*|[0-9]+(?:\.[0-9]+)?")


def extract_english_words(text: str) -> str:
    """Keep Latin-script words and numbers; drop Cyrillic."""
    if not text:
        return ""
    without_cyrillic = CYRILLIC.sub(" ", text)
    tokens = ENGLISH_TOKEN.findall(without_cyrillic)
    return " ".join(tokens).strip()


def _cyrillic_only(text: str) -> str:
    chunks = CYRILLIC.findall(text)
    if not chunks:
        return ""
    return " ".join(chunks).strip()


def format_ru_display(ru_text: str) -> str:
    """Cyrillic STT text for display under the English translation."""
    return _cyrillic_only((ru_text or "").strip())


def ru_to_english_display(ru_text: str) -> str:
    """
    Russian speech only: translate Cyrillic to English for display.

    Non-Cyrillic text on the Russian channel is ignored (no English STT path).
    """
    cyrillic = _cyrillic_only((ru_text or "").strip())
    if not cyrillic:
        return ""
    try:
        return extract_english_words(translate_ru_en(cyrillic))
    except Exception:
        return ""


def to_english_display(source: str) -> str:
    """Alias for Russian-only pipeline."""
    return ru_to_english_display(source)
