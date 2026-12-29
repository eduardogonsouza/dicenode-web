import { isSpeech, type SoundKind } from "./kinds";

const MUSIC_BITRATE = 96_000;
const SPEECH_BITRATE = 40_000;
const OPUS_SAMPLE_RATE = 48_000;

export async function compressSound(
  file: Blob,
  kind: SoundKind,
  onProgress?: (done: number) => void,
): Promise<Blob> {
  const {
    ALL_FORMATS,
    BlobSource,
    BufferTarget,
    canEncodeAudio,
    Conversion,
    Input,
    Output,
    Quality,
    WebMOutputFormat,
  } = await import("mediabunny");
  const speech = isSpeech(kind);
  const quality = new Quality({
    bitrate: speech ? SPEECH_BITRATE : MUSIC_BITRATE,
    bitrateMode: "variable",
  });
  if (!(await canEncodeAudio("opus", { quality, sampleRate: OPUS_SAMPLE_RATE }))) {
    return file;
  }
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryAudioTrack();
    if (!track) {
      return file;
    }
    const target = new BufferTarget();
    const conversion = await Conversion.init({
      input,
      output: new Output({ format: new WebMOutputFormat(), target }),
      tracks: "primary",
      video: { discard: true },
      audio: {
        codec: "opus",
        quality,
        sampleRate: OPUS_SAMPLE_RATE,
        numberOfChannels: speech ? 1 : Math.min(2, track.numberOfChannels),
      },
      tags: {},
      showWarnings: false,
    });
    if (!conversion.isValid) {
      return file;
    }
    conversion.onProgress = onProgress;
    await conversion.execute();
    const small = target.buffer && new Blob([target.buffer], { type: "audio/webm" });
    return small && small.size < file.size ? small : file;
  } catch {
    return file;
  } finally {
    input.dispose();
  }
}
