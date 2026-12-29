import type { AudioLibraryItem, SceneAudio } from "@/types/tabletop";

export function knownSceneAudio(
  audio: SceneAudio,
  library: readonly Pick<AudioLibraryItem, "id" | "kind">[],
): SceneAudio {
  const kinds = new Map(library.map(({ id, kind }) => [id, kind]));
  const { trackId, playlist, ambience } = audio;
  return {
    ...audio,
    trackId: trackId !== null && kinds.get(trackId) === "music" ? trackId : null,
    playlist: playlist.filter((id) => kinds.get(id) === "music"),
    ambience: ambience.filter((id) => kinds.get(id) === "ambient"),
  };
}

export function soundingAmbience(audio: SceneAudio): string[] {
  return audio.ambienceStopped ? [] : audio.ambience;
}

export function withAmbient(audio: SceneAudio, id: string, on: boolean): Partial<SceneAudio> {
  const others = soundingAmbience(audio).filter((entry) => entry !== id);
  if (on) {
    return { ambience: [...others, id], ambienceStopped: false };
  }
  return { ambience: audio.ambience.filter((entry) => entry !== id) };
}

export function silenced(audio: SceneAudio): Partial<SceneAudio> {
  return { status: "stopped", ambienceStopped: audio.ambience.length > 0 };
}
