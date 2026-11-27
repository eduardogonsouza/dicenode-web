import { useSyncExternalStore } from "react";
import { INK_DEFAULT } from "@/utils/forge/editor/tools";
import type { EditorEngine } from "@/utils/forge/editor/engine";
import type { EditorLive, EditorState } from "@/types/forge";

const IDLE_STATE: EditorState = {
  ready: false,
  tool: "select",
  ink: { ...INK_DEFAULT },
  doc: { w: 800, h: 1000 },
  zoom: 1,
  layers: [],
  selection: null,
  history: { entries: [], index: -1 },
  cropSize: null,
  hint: "",
  dirtyTick: 0,
  images: [],
};

const idleSubscribe = () => () => undefined;
const idleState = () => IDLE_STATE;

export function useEditorState(engine: EditorEngine | null): EditorState {
  return useSyncExternalStore(engine?.subscribe ?? idleSubscribe, engine?.getState ?? idleState);
}

export function useEditorLive(engine: EditorEngine): EditorLive {
  return useSyncExternalStore(engine.subscribeLive, engine.getLive);
}
