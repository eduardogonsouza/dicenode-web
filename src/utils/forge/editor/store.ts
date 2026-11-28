import { useSyncExternalStore } from "react";
import type { EditorEngine } from "@/utils/forge/editor/engine";
import type { EditorLive, EditorState } from "@/types/forge";

export function useEditorState(engine: EditorEngine): EditorState {
  return useSyncExternalStore(engine.subscribe, engine.getState);
}

export function useEditorLive(engine: EditorEngine): EditorLive {
  return useSyncExternalStore(engine.subscribeLive, engine.getLive);
}
