import type { z } from "zod";
import type { BlockSheet } from "@/types/blockSheet";

export interface GuideChoices {
  name: string;
  player: string;
}

export interface Guide<Choices extends GuideChoices> {
  steps: readonly { label: string; title: string; lead: string }[];
  choices: z.ZodType<Choices>;
  blank: () => Choices;
  missing: (choices: Choices) => (string | null)[];
  build: (choices: Choices) => BlockSheet;
}
