"use client";

import { useCallback, useRef, useState } from "react";
import { startCapture } from "@/lib/audio/capture";
import { PcmStreamer } from "@/lib/audio/pcmStreamer";
import { connectDeepgramLive } from "@/lib/deepgram/liveStream";
import { toEnglishDisplay } from "@/lib/englishText";
import {
  TranslateRateLimitError,
  translateRuEn,
} from "@/lib/translateRuEn";
import type {
  AudioSource,
  ConnectionStatus,
  TranscriptEntry,
} from "@/lib/types";

/** Groq free tier is ~30 RPM; pace partial updates below that. */
const PARTIAL_TRANSLATE_INTERVAL_MS = 2_500;
const RATE_LIMIT_RETRY_MS = 2_500;

function newEntryId(): string {
  return crypto.randomUUID();
}

export function useLiveTranscription() {
  const [status, setStatus] = useState<ConnectionStatus>("disconnected");
  const [error, setError] = useState<string | null>(null);
  const [entries, setEntries] = useState<TranscriptEntry[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);

  const captureRef = useRef<Awaited<ReturnType<typeof startCapture>> | null>(
    null
  );
  const streamerRef = useRef<PcmStreamer | null>(null);
  const deepgramRef = useRef<{
    sendAudio: (pcm: ArrayBuffer) => void;
    close: () => void;
  } | null>(null);
  const entriesRef = useRef<TranscriptEntry[]>([]);
  const isListeningRef = useRef(false);
  const startedAtRef = useRef<number | null>(null);

  const translateGenRef = useRef(0);
  const lastRuRef = useRef("");
  const lastTranslateAtRef = useRef(0);
  const translateInFlightRef = useRef(false);
  const pendingRuRef = useRef<{ text: string; commit: boolean } | null>(null);
  const rateLimitRetryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rateLimitRetryPayloadRef = useRef<{
    text: string;
    commit: boolean;
  } | null>(null);

  entriesRef.current = entries;

  const upsertDraft = useCallback((textRu: string, textEn?: string) => {
    const ru = textRu.trim();
    if (!ru && !textEn?.trim()) return;

    setEntries((prev) => {
      const committed = prev.filter((e) => !e.draft);
      const draft = prev.find((e) => e.draft);
      const en = textEn !== undefined ? toEnglishDisplay(textEn) : draft?.text ?? "";

      return [
        ...committed,
        {
          id: draft?.id ?? newEntryId(),
          text: en || draft?.text || "",
          textRu: ru || draft?.textRu,
          at: draft?.at ?? startedAtRef.current ?? Date.now(),
          draft: true,
        },
      ];
    });
  }, []);

  const commitPhrase = useCallback((textRu: string, textEn: string) => {
    const ru = textRu.trim();
    const text = toEnglishDisplay(textEn) || textEn.trim();
    if (!ru && !text) {
      setEntries((prev) => prev.filter((e) => !e.draft));
      return;
    }

    setEntries((prev) => {
      const committed = prev.filter((e) => !e.draft);
      const last = committed[committed.length - 1];
      if (last?.textRu === ru && last.text === text) {
        return committed;
      }
      return [
        ...committed,
        {
          id: newEntryId(),
          text,
          textRu: ru || undefined,
          at: Date.now(),
        },
      ];
    });
  }, []);

  const runTranslate = useCallback(
    async (textRu: string, force: boolean, commit: boolean) => {
      const ru = textRu.trim();
      if (!ru) return;

      const now = Date.now();
      if (!commit && ru === lastRuRef.current) {
        upsertDraft(ru);
        return;
      }
      if (
        !force &&
        !commit &&
        now - lastTranslateAtRef.current < PARTIAL_TRANSLATE_INTERVAL_MS
      ) {
        pendingRuRef.current = {
          text: ru,
          commit: pendingRuRef.current?.commit === true,
        };
        upsertDraft(ru);
        return;
      }

      if (translateInFlightRef.current) {
        pendingRuRef.current = { text: ru, commit: commit || pendingRuRef.current?.commit === true };
        upsertDraft(ru);
        return;
      }

      translateInFlightRef.current = true;
      const gen = ++translateGenRef.current;
      lastRuRef.current = ru;
      upsertDraft(ru);

      try {
        const textEn = await translateRuEn(ru);
        if (gen !== translateGenRef.current || !isListeningRef.current) return;
        lastTranslateAtRef.current = Date.now();
        upsertDraft(ru, textEn);
        if (commit) {
          commitPhrase(ru, textEn);
        }
      } catch (err) {
        if (!isListeningRef.current) return;
        if (err instanceof TranslateRateLimitError) {
          rateLimitRetryPayloadRef.current = {
            text: ru,
            commit:
              commit || rateLimitRetryPayloadRef.current?.commit === true,
          };
          if (!rateLimitRetryRef.current) {
            rateLimitRetryRef.current = setTimeout(() => {
              rateLimitRetryRef.current = null;
              const payload = rateLimitRetryPayloadRef.current;
              rateLimitRetryPayloadRef.current = null;
              if (payload && isListeningRef.current) {
                void runTranslate(payload.text, true, payload.commit);
              }
            }, RATE_LIMIT_RETRY_MS);
          }
          return;
        }
        const message =
          err instanceof Error ? err.message : "Translation failed.";
        setError(message);
        setStatus("error");
      } finally {
        translateInFlightRef.current = false;
        const pending = pendingRuRef.current;
        pendingRuRef.current = null;
        if (pending) {
          void runTranslate(pending.text, true, pending.commit);
        }
      }
    },
    [commitPhrase, upsertDraft]
  );

  const commitOpenDraft = useCallback(() => {
    const draft = entriesRef.current.find((e) => e.draft);
    if (!draft?.textRu?.trim()) {
      setEntries((prev) => prev.filter((e) => !e.draft));
      return;
    }
    commitPhrase(draft.textRu, draft.text);
    setEntries((prev) => prev.filter((e) => !e.draft));
  }, [commitPhrase]);

  const stop = useCallback(() => {
    translateGenRef.current += 1;
    if (rateLimitRetryRef.current) {
      clearTimeout(rateLimitRetryRef.current);
      rateLimitRetryRef.current = null;
    }
    rateLimitRetryPayloadRef.current = null;
    commitOpenDraft();
    deepgramRef.current?.close();
    deepgramRef.current = null;

    streamerRef.current?.stop();
    streamerRef.current = null;

    captureRef.current?.stop();
    captureRef.current = null;

    const wasListening = isListeningRef.current;
    isListeningRef.current = false;
    setIsListening(false);
    setStatus("disconnected");
    startedAtRef.current = null;
    lastRuRef.current = "";
    if (wasListening) {
      setSessionEnded(true);
    }
  }, [commitOpenDraft]);

  const start = useCallback(
    async (source: AudioSource, micGain = 1, tabGain = 1) => {
      if (isListening) return;

      setError(null);
      setSessionEnded(false);
      setEntries([]);
      setStatus("connecting");
      startedAtRef.current = Date.now();
      lastRuRef.current = "";
      lastTranslateAtRef.current = 0;

      try {
        const capture = await startCapture({ source, micGain, tabGain });
        captureRef.current = capture;

        const deepgram = await connectDeepgramLive({
          onReady: () => setStatus("listening"),
          onPartial: (textRu) => {
            upsertDraft(textRu);
          },
          onSegmentFinal: (textRu) => {
            void runTranslate(textRu, false, false);
          },
          onUtteranceEnd: (textRu) => {
            void runTranslate(textRu, true, true);
          },
          onError: (message) => {
            setError(message);
            setStatus("error");
          },
          onClose: () => {
            if (isListeningRef.current) {
              isListeningRef.current = false;
              setIsListening(false);
              setStatus("disconnected");
              setSessionEnded(true);
            }
          },
        });
        deepgramRef.current = deepgram;

        const streamer = new PcmStreamer();
        streamerRef.current = streamer;

        await streamer.start(capture.stream, (pcm) => {
          deepgram.sendAudio(pcm);
        });

        isListeningRef.current = true;
        setIsListening(true);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to start listening.";
        setError(message);
        setStatus("error");
        stop();
      }
    },
    [isListening, runTranslate, stop, upsertDraft]
  );

  const clearTranscript = useCallback(() => {
    setEntries([]);
    startedAtRef.current = null;
    setSessionEnded(false);
  }, []);

  return {
    status,
    error,
    entries,
    isListening,
    sessionEnded,
    start,
    stop,
    clearTranscript,
  };
}
