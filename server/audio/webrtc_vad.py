"""Lightweight pause detection via WebRTC VAD (no PyTorch)."""

from __future__ import annotations

import logging
from collections.abc import Callable

import webrtcvad

from config import VAD_AGGRESSIVENESS, VAD_FRAME_MS, VAD_MIN_SILENCE_MS

logger = logging.getLogger(__name__)

SAMPLE_RATE = 16000
FRAME_BYTES = int(SAMPLE_RATE * VAD_FRAME_MS / 1000) * 2  # 16-bit PCM


class WebRtcVad:
    """Calls on_pause after sustained silence following speech."""

    def __init__(
        self,
        on_pause: Callable[[], None],
        *,
        aggressiveness: int = VAD_AGGRESSIVENESS,
        min_silence_ms: int = VAD_MIN_SILENCE_MS,
    ) -> None:
        self._on_pause = on_pause
        self._vad = webrtcvad.Vad(max(0, min(3, aggressiveness)))
        self._silence_frames_needed = max(1, min_silence_ms // VAD_FRAME_MS)
        self._buffer = b""
        self._silence_frames = 0
        self._had_speech = False
        self._pause_fired = False

    def feed(self, pcm: bytes) -> None:
        if not pcm:
            return
        self._buffer += pcm
        while len(self._buffer) >= FRAME_BYTES:
            frame = self._buffer[:FRAME_BYTES]
            self._buffer = self._buffer[FRAME_BYTES:]
            speech = self._vad.is_speech(frame, SAMPLE_RATE)
            if speech:
                self._had_speech = True
                self._silence_frames = 0
                self._pause_fired = False
            elif self._had_speech:
                self._silence_frames += 1
                if (
                    self._silence_frames >= self._silence_frames_needed
                    and not self._pause_fired
                ):
                    self._pause_fired = True
                    self._had_speech = False
                    self._silence_frames = 0
                    self._on_pause()

    def reset(self) -> None:
        self._buffer = b""
        self._silence_frames = 0
        self._had_speech = False
        self._pause_fired = False


def warmup_vad() -> None:
    WebRtcVad(lambda: None)
