"""Fast ru→en via Argos Translate (CTranslate2 / OPUS-MT backend)."""

from __future__ import annotations

from translate.argos import translate_ru_en, warmup as argos_warmup


def warmup() -> None:
    argos_warmup()
