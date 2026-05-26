from __future__ import annotations

from config import TRANSLATOR

if TRANSLATOR in ("fast", "argos", "ct2"):
    from translate.fast import translate_ru_en, warmup as warmup_translator
elif TRANSLATOR == "opus":
    from translate.opus_mt import translate_ru_en, warmup as warmup_translator
else:
    raise ValueError(
        f"Unknown TRANSLATOR={TRANSLATOR!r}. Use fast, argos, ct2, or opus."
    )

__all__ = ["translate_ru_en", "warmup_translator"]
