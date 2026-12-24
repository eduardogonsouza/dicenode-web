import { z } from "zod";
import { localPreference } from "@/utils/tabletop/editor/preferences";

export const [useForgeFull, setForgeFull] = localPreference(
  "dicenode-forge-full",
  z.boolean(),
  false,
);
