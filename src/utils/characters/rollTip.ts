import { z } from "zod";
import { localPreference } from "@/utils/tabletop/editor/preferences";

export const [useRollTipSeen, setRollTipSeen] = localPreference(
  "dicenode-roll-tip-seen",
  z.boolean(),
  false,
);
