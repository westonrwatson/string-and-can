class PcmProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.targetRate = 16000;
    this.buffer = [];
    this.chunkSamples = 3200; // 200ms at 16kHz
  }

  downsample(input, inputRate) {
    if (inputRate === this.targetRate) {
      return input;
    }
    const ratio = inputRate / this.targetRate;
    const newLength = Math.floor(input.length / ratio);
    const result = new Float32Array(newLength);
    for (let i = 0; i < newLength; i++) {
      const idx = Math.floor(i * ratio);
      result[i] = input[idx];
    }
    return result;
  }

  floatTo16BitPCM(float32) {
    const buffer = new ArrayBuffer(float32.length * 2);
    const view = new DataView(buffer);
    for (let i = 0; i < float32.length; i++) {
      const s = Math.max(-1, Math.min(1, float32[i]));
      view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    return buffer;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0]) {
      return true;
    }

    const channel = input[0];
    const downsampled = this.downsample(channel, sampleRate);

    for (let i = 0; i < downsampled.length; i++) {
      this.buffer.push(downsampled[i]);
    }

    while (this.buffer.length >= this.chunkSamples) {
      const chunk = this.buffer.splice(0, this.chunkSamples);
      const pcm = this.floatTo16BitPCM(new Float32Array(chunk));
      this.port.postMessage(pcm, [pcm]);
    }

    return true;
  }
}

registerProcessor("pcm-processor", PcmProcessor);
