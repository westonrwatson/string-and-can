"""Silero VAD — detect end of speech for phrase boundaries."""

from __future__ import annotations

import logging
from collections.abc import Callable

import numpy as np
import torch

from config import VAD_MIN_SILENCE_MS, VAD_THRESHOLD

logger = logging.getLogger(__name__)

_model = None
_utils = None
_ready = False

SAMPLE_RATE = 16000
WINDOW_SAMPLES = 512


def _load_model() -> None:
    global _model, _utils, _ready
    if _ready:
        return
    logger.info("Loading Silero VAD …")
    _model, _utils = torch.hub.load(
        repo_or_dir="snakers4/silero-vad",
        model="silero_vad",
        trust_repo=True,
    )
    _ready = True
    logger.info("Silero VAD ready.")


def warmup_vad() -> None:
    _load_model()


class SileroVad:
    """Stream PCM int16 @ 16 kHz; call on_pause when the speaker stops."""

    def __init__(
        self,
        on_pause: Callable[[], None],
        *,
        threshold: float = VAD_THRESHOLD,
        min_silence_ms: int = VAD_MIN_SILENCE_MS,
    ) -> None:
        _load_model()
        assert _model is not None and _utils is not None
        (_, _, _, VADIterator, _) = _utils
        self._on_pause = on_pause
        self._iterator = VADIterator(
            _model,
            threshold=threshold,
            sampling_rate=SAMPLE_RATE,
            min_silence_duration_ms=min_silence_ms,
            speech_pad_ms=120,
        )
        self._buffer = np.array([], dtype=np.float32)

    def feed(self, pcm: bytes) -> None:
        if not pcm:
            return
        samples = np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768.0
        self._buffer = np.concatenate((self._buffer, samples))

        while len(self._buffer) >= WINDOW_SAMPLES:
            chunk = torch.from_numpy(self._buffer[:WINDOW_SAMPLES])
            self._buffer = self._buffer[WINDOW_SAMPLES:]
            event = self._iterator(chunk, return_seconds=False)
            if event and "end" in event:
                self._on_pause()

    def reset(self) -> None:
        global _model
        self._buffer = np.array([], dtype=np.float32)
        _load_model()
        assert _model is not None and _utils is not None
        (_, _, _, VADIterator, _) = _utils
        self._iterator = VADIterator(
            _model,
            threshold=VAD_THRESHOLD,
            sampling_rate=SAMPLE_RATE,
            min_silence_duration_ms=VAD_MIN_SILENCE_MS,
            speech_pad_ms=120,
        )
