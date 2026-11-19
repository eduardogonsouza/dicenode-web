import { useSyncExternalStore } from "react";
import { z } from "zod";
import { readStored, writeStored } from "@/utils/storage";

const MOTION_KEY = "dicenode-motion";

const motionModeSchema = z.enum(["device", "always"]).catch("device");

export type MotionMode = z.output<typeof motionModeSchema>;

const listeners = new Set<() => void>();
let mode: MotionMode = readStored(MOTION_KEY, motionModeSchema) ?? "device";

function apply() {
  if (mode === "always") {
    document.documentElement.dataset.reduceMotion = "";
  } else {
    delete document.documentElement.dataset.reduceMotion;
  }
}

apply();

export function setMotionMode(next: MotionMode) {
  mode = next;
  writeStored(MOTION_KEY, next);
  apply();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useMotionMode() {
  return useSyncExternalStore(subscribe, () => mode);
}
