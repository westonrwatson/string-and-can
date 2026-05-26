"use client";

import { useCallback, useRef, useState } from "react";
import { startCapture } from "@/lib/audio/capture";
import { PcmStreamer } from "@/lib/audio/pcmStreamer";
import { toEnglishDisplay } from "@/lib/englishText";
import type {
  AudioSource,
  ConnectionStatus,
  ServerMessage,
  Transcript,
} from "@/lib/types";

const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8000/ws/transcribe";

function parseMessage(data: string): ServerMessage | null {
  try {
    return JSON.parse(data) as ServerMessage;
  } catch {
    return null;
  }
}

export function useLiveTranscription() {
  const [status, setStatus] = useState<ConnectionStatus>("disconnected");
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<Transcript | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const captureRef = useRef<Awaited<ReturnType<typeof startCapture>> | null>(
    null
  );
  const streamerRef = useRef<PcmStreamer | null>(null);
  const isListeningRef = useRef(false);
  const startedAtRef = useRef<number | null>(null);

  const setLiveText = useCallback((textEn: string, textRu: string) => {
    const text = toEnglishDisplay(textEn);
    const ru = (textRu ?? "").trim();
    if (!text && !ru) return;
    setTranscript((prev) => ({
      text,
      textRu: ru || undefined,
      at: prev?.at ?? startedAtRef.current ?? Date.now(),
    }));
  }, []);

  const handleServerMessage = useCallback(
    (msg: ServerMessage) => {
      switch (msg.type) {
        case "ready":
          setStatus("listening");
          break;
        case "partial":
          break;
        case "partial_translation":
        case "final":
          setLiveText(msg.textEn, msg.textRu);
          break;
        case "error":
          setError(msg.message);
          setStatus("error");
          break;
      }
    },
    [setLiveText]
  );

  const stop = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "stop" }));
      wsRef.current.close();
    }
    wsRef.current = null;

    streamerRef.current?.stop();
    streamerRef.current = null;

    captureRef.current?.stop();
    captureRef.current = null;

    const wasListening = isListeningRef.current;
    isListeningRef.current = false;
    setIsListening(false);
    setStatus("disconnected");
    startedAtRef.current = null;
    if (wasListening) {
      setSessionEnded(true);
    }
  }, []);

  const start = useCallback(
    async (source: AudioSource, micGain = 1, tabGain = 1) => {
      if (isListening) return;

      setError(null);
      setSessionEnded(false);
      setStatus("connecting");
      startedAtRef.current = Date.now();

      try {
        const capture = await startCapture({ source, micGain, tabGain });
        captureRef.current = capture;

        const ws = new WebSocket(WS_URL);
        ws.binaryType = "arraybuffer";
        wsRef.current = ws;

        await new Promise<void>((resolve, reject) => {
          const timeout = setTimeout(() => {
            reject(new Error("Connection to transcription server timed out."));
          }, 10000);

          ws.onopen = () => {
            clearTimeout(timeout);
            ws.send(JSON.stringify({ type: "config", source }));
            resolve();
          };

          ws.onerror = () => {
            clearTimeout(timeout);
            reject(
              new Error(
                "Could not connect to server. Is it running on port 8000?"
              )
            );
          };
        });

        ws.onmessage = (event) => {
          if (typeof event.data !== "string") return;
          const msg = parseMessage(event.data);
          if (msg) handleServerMessage(msg);
        };

        ws.onclose = () => {
          if (isListeningRef.current) {
            isListeningRef.current = false;
            setStatus("disconnected");
            setIsListening(false);
            setSessionEnded(true);
          }
        };

        const streamer = new PcmStreamer();
        streamerRef.current = streamer;

        await streamer.start(capture.stream, (pcm) => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(pcm);
          }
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
    [handleServerMessage, isListening, stop]
  );

  const clearTranscript = useCallback(() => {
    setTranscript(null);
    startedAtRef.current = null;
    setSessionEnded(false);
  }, []);

  return {
    status,
    error,
    transcript,
    isListening,
    sessionEnded,
    start,
    stop,
    clearTranscript,
  };
}
