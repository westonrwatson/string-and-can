const LISTEN_PARAMS = new URLSearchParams({
  model: "nova-2",
  language: "ru",
  encoding: "linear16",
  sample_rate: "16000",
  channels: "1",
  interim_results: "true",
  punctuate: "true",
  smart_format: "true",
  /** Longer pauses before phrase breaks → bigger transcript chunks */
  endpointing: "1500",
  utterance_end_ms: "2500",
});

export interface DeepgramLiveHandlers {
  onReady: () => void;
  onPartial: (textRu: string) => void;
  /** Deepgram segment done; update live draft without committing a line */
  onSegmentFinal: (textRu: string) => void;
  /** Speaker paused (utterance end); commit a transcript line */
  onUtteranceEnd: (textRu: string) => void;
  onError: (message: string) => void;
  onClose: () => void;
}

interface DeepgramResultMessage {
  type?: string;
  channel?: { alternatives?: Array<{ transcript?: string }> };
  is_final?: boolean;
  speech_final?: boolean;
}

function transcriptFromMessage(msg: DeepgramResultMessage): string {
  return (msg.channel?.alternatives?.[0]?.transcript ?? "").trim();
}

export async function connectDeepgramLive(
  handlers: DeepgramLiveHandlers
): Promise<{ sendAudio: (pcm: ArrayBuffer) => void; close: () => void }> {
  const tokenRes = await fetch("/api/deepgram/token");
  const tokenData = (await tokenRes.json()) as {
    token?: string;
    scheme?: "bearer" | "token";
    error?: string;
  };
  if (!tokenRes.ok || !tokenData.token) {
    throw new Error(
      tokenData.error ??
        "Could not get Deepgram credentials. Add DEEPGRAM_API_KEY in Vercel."
    );
  }

  const scheme = tokenData.scheme ?? "bearer";
  const url = `wss://api.deepgram.com/v1/listen?${LISTEN_PARAMS.toString()}`;
  const ws = new WebSocket(url, [scheme, tokenData.token]);
  ws.binaryType = "arraybuffer";

  let closed = false;

  const close = () => {
    if (closed) return;
    closed = true;
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "CloseStream" }));
      ws.close();
    } else if (ws.readyState === WebSocket.CONNECTING) {
      ws.close();
    }
  };

  await new Promise<void>((resolve, reject) => {
    let connected = false;
    const timeout = setTimeout(() => {
      reject(new Error("Deepgram connection timed out."));
    }, 12000);

    const fail = (message: string) => {
      if (connected) return;
      clearTimeout(timeout);
      reject(new Error(message));
    };

    ws.onopen = () => {
      connected = true;
      clearTimeout(timeout);
      handlers.onReady();
      resolve();
    };

    ws.onerror = () => {
      fail("Could not connect to Deepgram.");
    };

    ws.onclose = (event) => {
      if (connected) return;
      fail(
        `Deepgram closed the connection (${event.code}${event.reason ? `: ${event.reason}` : ""}). Check API key and credits.`
      );
    };
  });

  let lastFinalText = "";

  ws.onmessage = (event) => {
    if (typeof event.data !== "string") return;
    let msg: DeepgramResultMessage;
    try {
      msg = JSON.parse(event.data) as DeepgramResultMessage;
    } catch {
      return;
    }

    if (msg.type === "Results") {
      const text = transcriptFromMessage(msg);
      if (!text) return;
      if (msg.speech_final) {
        if (text === lastFinalText) return;
        lastFinalText = text;
        handlers.onUtteranceEnd(text);
      } else if (msg.is_final) {
        handlers.onSegmentFinal(text);
      } else {
        handlers.onPartial(text);
      }
    }
  };

  ws.onerror = () => {
    if (!closed) handlers.onError("Deepgram connection error.");
  };

  ws.onclose = () => {
    if (!closed) handlers.onClose();
    closed = true;
  };

  return {
    sendAudio: (pcm) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(pcm);
      }
    },
    close,
  };
}
