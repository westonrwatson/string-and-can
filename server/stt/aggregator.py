"""Accumulate speech into one flowing transcript; insert periods after pauses."""

from __future__ import annotations

import asyncio
import logging
from dataclasses import dataclass
from typing import Awaitable, Callable

from config import PAUSE_TIMER_SEC, USE_VAD

logger = logging.getLogger(__name__)


@dataclass
class _Segment:
    ru: str
    en: str


def _coalesce_segment(previous: str, new: str) -> str:
    prev = " ".join(previous.split())
    nxt = " ".join(new.split())
    if not prev:
        return nxt
    if not nxt:
        return prev

    prev_l, nxt_l = prev.lower(), nxt.lower()
    if nxt_l == prev_l:
        return prev
    if nxt_l.startswith(prev_l):
        return nxt
    if prev_l.startswith(nxt_l):
        return prev
    if prev_l in nxt_l:
        return nxt
    if nxt_l in prev_l:
        return prev

    prev_words = prev_l.split()
    nxt_words = nxt_l.split()
    if len(nxt_words) > len(prev_words) and nxt_words[: len(prev_words)] == prev_words:
        return nxt

    return ""


def _end_with_period(text: str) -> str:
    text = " ".join(text.split())
    if not text:
        return ""
    if text[-1] in ".!?…":
        return text
    return f"{text}."


def _append_phrase(committed: str, phrase: str) -> str:
    phrase = _end_with_period(phrase)
    if not phrase:
        return committed
    if not committed:
        return phrase
    return f"{committed} {phrase}"


class FlowingTranscript:
    """One continuous EN/RU transcript; pauses become sentence periods."""

    def __init__(
        self,
        loop: asyncio.AbstractEventLoop,
        on_update: Callable[[str, str], Awaitable[None]],
        *,
        use_vad: bool = USE_VAD,
        pause_sec: float = PAUSE_TIMER_SEC,
    ) -> None:
        self._loop = loop
        self._on_update = on_update
        self._use_vad = use_vad
        self._pause_sec = pause_sec
        self._committed_en = ""
        self._committed_ru = ""
        self._pending: list[_Segment] = []
        self._pause_timer: asyncio.TimerHandle | None = None

    def _cancel_timer(self) -> None:
        if self._pause_timer is not None:
            self._pause_timer.cancel()
            self._pause_timer = None

    def _schedule_pause(self) -> None:
        self._cancel_timer()
        self._pause_timer = self._loop.call_later(
            self._pause_sec,
            lambda: asyncio.ensure_future(self._close_phrase()),
        )

    def _pending_en(self) -> str:
        return " ".join(s.en for s in self._pending if s.en).strip()

    def _pending_ru(self) -> str:
        return " ".join(s.ru for s in self._pending if s.ru).strip()

    def _merge_pending(self, ru: str, en: str) -> None:
        ru = " ".join(ru.split())
        en = " ".join(en.split())
        if not en and not ru:
            return
        if not en:
            self._pending.append(_Segment(ru, ""))
            return
        if self._pending:
            merged_en = _coalesce_segment(self._pending[-1].en, en)
            if merged_en:
                seg = self._pending[-1]
                seg.en = merged_en
                if ru:
                    merged_ru = _coalesce_segment(seg.ru, ru) or ru
                    seg.ru = merged_ru
            else:
                self._pending.append(_Segment(ru, en))
        else:
            self._pending.append(_Segment(ru, en))

    def add_segment(self, ru: str, en: str) -> None:
        self._merge_pending(ru, en)
        if not self._use_vad:
            self._schedule_pause()

    async def commit_phrase(self) -> None:
        """Flush pending text into the transcript and end the phrase with a period."""
        await self._close_phrase()

    async def close_phrase(self) -> None:
        await self.commit_phrase()

    async def _close_phrase(self) -> None:
        self._cancel_timer()
        if not self._pending:
            return
        phrase_en = self._pending_en()
        phrase_ru = self._pending_ru()
        self._pending = []
        if phrase_en:
            self._committed_en = _append_phrase(self._committed_en, phrase_en)
        if phrase_ru:
            self._committed_ru = _append_phrase(self._committed_ru, phrase_ru)
        try:
            await self._on_update(self._committed_en, self._committed_ru)
        except Exception:
            logger.exception("Failed to update flowing transcript")

    def committed_en(self) -> str:
        return self._committed_en

    def committed_ru(self) -> str:
        return self._committed_ru

    def display_en(self, partial_en: str = "") -> str:
        pending = self._pending_en()
        partial_en = " ".join(partial_en.split())
        if partial_en:
            pending = (
                _coalesce_segment(pending, partial_en) or partial_en
                if pending
                else partial_en
            )
        if not self._committed_en:
            return pending
        if not pending:
            return self._committed_en
        return f"{self._committed_en} {pending}"

    def display_ru(self, partial_ru: str = "") -> str:
        pending = self._pending_ru()
        partial_ru = " ".join(partial_ru.split())
        if partial_ru:
            pending = (
                _coalesce_segment(pending, partial_ru) or partial_ru
                if pending
                else partial_ru
            )
        if not self._committed_ru:
            return pending
        if not pending:
            return self._committed_ru
        return f"{self._committed_ru} {pending}"

    async def flush_all(self) -> None:
        self._cancel_timer()
        if self._pending:
            await self.close_phrase()
