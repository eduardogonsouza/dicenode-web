import { useEffect, useRef } from "react";

export const SAVE_DELAY_MS = 600;

export function useDebouncedSave<T>(
  value: T,
  saved: T,
  save: (value: T) => void,
  delay = SAVE_DELAY_MS,
) {
  const latest = useRef({ value, saved, save });

  useEffect(() => {
    latest.current = { value, saved, save };
  });

  useEffect(() => {
    if (Object.is(value, saved)) {
      return;
    }
    const timer = setTimeout(() => save(value), delay);
    return () => clearTimeout(timer);
  }, [value, saved, save, delay]);

  useEffect(
    () => () => {
      const pending = latest.current;
      if (!Object.is(pending.value, pending.saved)) {
        pending.save(pending.value);
      }
    },
    [],
  );
}
