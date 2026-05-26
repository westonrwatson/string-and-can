function getWorkletUrl(): string {
  if (typeof chrome !== "undefined" && chrome.runtime?.getURL) {
    return chrome.runtime.getURL("pcm-processor.js");
  }
  return "/pcm-processor.js";
}

export class PcmStreamer {
  private audioContext: AudioContext | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private onChunk: ((pcm: ArrayBuffer) => void) | null = null;

  async start(
    stream: MediaStream,
    onChunk: (pcm: ArrayBuffer) => void
  ): Promise<void> {
    this.onChunk = onChunk;
    this.audioContext = new AudioContext();
    await this.audioContext.audioWorklet.addModule(getWorkletUrl());

    this.sourceNode = this.audioContext.createMediaStreamSource(stream);
    this.workletNode = new AudioWorkletNode(
      this.audioContext,
      "pcm-processor"
    );

    this.workletNode.port.onmessage = (event: MessageEvent<ArrayBuffer>) => {
      this.onChunk?.(event.data);
    };

    this.sourceNode.connect(this.workletNode);
  }

  stop(): void {
    this.workletNode?.disconnect();
    this.sourceNode?.disconnect();
    this.audioContext?.close();
    this.workletNode = null;
    this.sourceNode = null;
    this.audioContext = null;
    this.onChunk = null;
  }
}
