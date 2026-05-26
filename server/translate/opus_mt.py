"""Helsinki-NLP OPUS-MT Russian → English (MarianMT via transformers)."""

from __future__ import annotations

import logging

from config import OPUS_MODEL_ID

logger = logging.getLogger(__name__)

_tokenizer = None
_model = None
_ready = False


def _load() -> None:
    global _tokenizer, _model, _ready
    if _ready:
        return

    from transformers import MarianMTModel, MarianTokenizer

    logger.info("Loading OPUS-MT model %s …", OPUS_MODEL_ID)
    _tokenizer = MarianTokenizer.from_pretrained(OPUS_MODEL_ID)
    _model = MarianMTModel.from_pretrained(OPUS_MODEL_ID)
    _model.eval()
    _ready = True
    logger.info("OPUS-MT ready.")


def warmup() -> None:
    _load()
    translate_ru_en("привет")


def translate_ru_en(text: str) -> str:
    text = " ".join(text.split())
    if not text:
        return ""

    import torch

    _load()
    assert _tokenizer is not None and _model is not None

    batch = _tokenizer(
        [text],
        return_tensors="pt",
        padding=True,
        truncation=True,
        max_length=512,
    )
    with torch.inference_mode():
        output = _model.generate(
            **batch,
            max_length=512,
            num_beams=1,
            do_sample=False,
        )
    return _tokenizer.decode(output[0], skip_special_tokens=True).strip()
