import { useState } from "react";
import { z } from "zod";
import { STAMP_ICON_PATTERN } from "@/features/tabletop/model/schema";
import { readStored, writeStored } from "@/lib/storage";
import { DEFAULT_RECENT, pushRecent, RECENT_LIMIT } from "./catalog";

const RECENT_KEY = "dicenode-stamps";
const recentSchema = z.array(z.string().regex(STAMP_ICON_PATTERN)).max(RECENT_LIMIT);

export function useRecentStamps() {
  const [recent, setRecent] = useState<string[]>(
    () => readStored(RECENT_KEY, recentSchema) ?? [...DEFAULT_RECENT],
  );
  const remember = (icon: string) => {
    const next = pushRecent(recent, icon);
    setRecent(next);
    writeStored(RECENT_KEY, next);
  };
  return { recent, remember };
}
