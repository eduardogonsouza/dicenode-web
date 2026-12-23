import { useCallback, useEffect, useRef, useState } from "react";

function synchronize(element: HTMLAudioElement, start: number) {
  const { duration, currentTime, loop } = element;
  if (!Number.isFinite(duration) || duration <= 0) return;
  const elapsed = Math.max(0, (performance.now() - start) / 1000);
  const target = loop ? elapsed % duration : Math.min(elapsed, duration);
  const difference = Math.abs(currentTime - target);
  const drift = loop ? Math.min(difference, duration - difference) : difference;
  if (drift > 0.25 || (!loop && target === duration && !element.ended)) {
    element.currentTime = target;
  }
}

export function usePlayerAudio(
  url: string | null,
  volume: number,
  loop: boolean,
  musicStart: number | null,
  effectsVolume: number,
) {
  const [enabled, setEnabled] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const active = useRef(new Map<HTMLAudioElement, number | null>());
  const music = useRef<HTMLAudioElement | null>(null);

  const play = useCallback((element: HTMLAudioElement, effectLevel: number | null = null) => {
    active.current.set(element, effectLevel);
    const release = () => active.current.delete(element);
    element.onended = release;
    element.onerror = release;
    void element.play().catch((error: unknown) => {
      if (!active.current.has(element)) return;
      if (error instanceof DOMException && error.name === "NotAllowedError") {
        setBlocked(true);
      } else {
        release();
      }
    });
  }, []);

  useEffect(() => {
    if (!url || !enabled) return;
    const element = new Audio(url);
    const elements = active.current;
    music.current = element;
    play(element);
    return () => {
      music.current = null;
      elements.delete(element);
      element.pause();
    };
  }, [url, enabled, play]);

  useEffect(() => {
    if (music.current) {
      music.current.loop = loop;
      music.current.volume = volume;
    }
  }, [url, volume, loop, enabled]);

  useEffect(() => {
    const element = music.current;
    if (!element || musicStart === null) return;
    const align = () => synchronize(element, musicStart);
    align();
    element.addEventListener("loadedmetadata", align);
    element.addEventListener("play", align);
    return () => {
      element.removeEventListener("loadedmetadata", align);
      element.removeEventListener("play", align);
    };
  }, [url, enabled, loop, musicStart]);

  useEffect(() => {
    active.current.forEach((level, element) => {
      if (level !== null) element.volume = level * effectsVolume;
    });
  }, [effectsVolume]);

  function playEffect(url: string, level: number) {
    if (!enabled || blocked) return;
    const element = new Audio(url);
    element.volume = level * effectsVolume;
    play(element, level);
  }

  const unlock = useCallback(() => {
    setBlocked(false);
    active.current.forEach((level, element) => {
      if (element.paused) play(element, level);
    });
  }, [play]);

  useEffect(() => {
    if (!blocked) return;
    window.addEventListener("click", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("click", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [blocked, unlock]);

  useEffect(() => {
    const elements = active.current;
    return () => {
      for (const element of elements.keys()) element.pause();
      elements.clear();
    };
  }, []);

  function toggle() {
    if (blocked) {
      unlock();
      return;
    }
    for (const element of active.current.keys()) element.muted = enabled;
    setEnabled(!enabled);
  }

  return { soundOn: enabled && !blocked, blocked: enabled && blocked, toggle, playEffect };
}
