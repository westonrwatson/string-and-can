export type AudioSource = "mic" | "tab" | "both";

export interface CaptureOptions {
  source: AudioSource;
  micGain?: number;
  tabGain?: number;
}

export interface AudioCaptureHandle {
  stream: MediaStream;
  micStream: MediaStream | null;
  tabStream: MediaStream | null;
  stop: () => void;
}

async function getMicStream(): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
    video: false,
  });
}

async function getTabStream(): Promise<MediaStream> {
  const displayStream = await navigator.mediaDevices.getDisplayMedia({
    video: true,
    audio: true,
  });

  displayStream.getVideoTracks().forEach((track) => {
    track.stop();
    displayStream.removeTrack(track);
  });

  const audioTracks = displayStream.getAudioTracks();
  if (audioTracks.length === 0) {
    displayStream.getTracks().forEach((t) => t.stop());
    throw new Error(
      "No tab audio detected. Select a browser tab and enable “Share tab audio”."
    );
  }

  return new MediaStream(audioTracks);
}

function mixStreams(
  micStream: MediaStream | null,
  tabStream: MediaStream | null,
  micGain: number,
  tabGain: number
): MediaStream {
  const audioContext = new AudioContext();
  const destination = audioContext.createMediaStreamDestination();

  if (micStream) {
    const micSource = audioContext.createMediaStreamSource(micStream);
    const micGainNode = audioContext.createGain();
    micGainNode.gain.value = micGain;
    micSource.connect(micGainNode);
    micGainNode.connect(destination);
  }

  if (tabStream) {
    const tabSource = audioContext.createMediaStreamSource(tabStream);
    const tabGainNode = audioContext.createGain();
    tabGainNode.gain.value = tabGain;
    tabSource.connect(tabGainNode);
    tabGainNode.connect(destination);
  }

  return destination.stream;
}

export async function startCapture(
  options: CaptureOptions
): Promise<AudioCaptureHandle> {
  const { source, micGain = 1, tabGain = 1 } = options;

  let micStream: MediaStream | null = null;
  let tabStream: MediaStream | null = null;

  if (source === "mic" || source === "both") {
    micStream = await getMicStream();
  }

  if (source === "tab" || source === "both") {
    tabStream = await getTabStream();
  }

  let stream: MediaStream;

  if (source === "both" && micStream && tabStream) {
    stream = mixStreams(micStream, tabStream, micGain, tabGain);
  } else if (micStream) {
    stream = micStream;
  } else if (tabStream) {
    stream = tabStream;
  } else {
    throw new Error("No audio source available.");
  }

  const stop = () => {
    micStream?.getTracks().forEach((t) => t.stop());
    tabStream?.getTracks().forEach((t) => t.stop());
    stream.getTracks().forEach((t) => t.stop());
  };

  return { stream, micStream, tabStream, stop };
}
