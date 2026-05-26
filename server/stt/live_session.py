"""Simple live RU/EN display: committed phrases + current partial tail."""

from __future__ import annotations


class LiveSession:
    def __init__(self) -> None:
        self._committed_ru: list[str] = []
        self._committed_en: list[str] = []
        self._live_ru = ""
        self._last_live_en = ""

    def update_partial(self, partial_ru: str) -> None:
        partial_ru = " ".join(partial_ru.split())
        if not partial_ru:
            return
        # Vosk partials sometimes shrink mid-utterance; ignore regressions.
        if not self._live_ru or len(partial_ru) >= len(self._live_ru):
            self._live_ru = partial_ru

    def commit_final(self, ru: str, en: str) -> None:
        ru = " ".join(ru.split())
        en = " ".join(en.split())
        if ru and (not self._committed_ru or self._committed_ru[-1] != ru):
            self._committed_ru.append(ru)
        if en and (not self._committed_en or self._committed_en[-1] != en):
            self._committed_en.append(en)
        self._live_ru = ""
        self._last_live_en = ""

    @property
    def live_ru(self) -> str:
        return self._live_ru

    def set_live_en(self, en: str) -> None:
        self._last_live_en = " ".join(en.split())

    def snapshot(self) -> tuple[str, str]:
        ru_parts = list(self._committed_ru)
        if self._live_ru:
            ru_parts.append(self._live_ru)
        en_parts = list(self._committed_en)
        if self._last_live_en:
            en_parts.append(self._last_live_en)
        return " ".join(ru_parts).strip(), " ".join(en_parts).strip()
