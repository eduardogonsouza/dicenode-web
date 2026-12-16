import { useState } from "react";
import { z } from "zod";
import { readStored, writeStored } from "@/utils/storage";
import type { BrowseView } from "@/types/browse";
import { useMediaQuery } from "./browser";

const viewSchema = z.enum(["list", "grid"]);

export function useBrowseView(screen: "agents" | "bestiary" | "campaigns", fallback: BrowseView) {
  const key = `dicenode-view:${screen}`;
  const [view, setView] = useState<BrowseView>(() => readStored(key, viewSchema) ?? fallback);
  const phone = useMediaQuery("(max-width: 760px)");
  const choose = (next: BrowseView) => {
    setView(next);
    writeStored(key, next);
  };
  return [phone ? fallback : view, choose] as const;
}
