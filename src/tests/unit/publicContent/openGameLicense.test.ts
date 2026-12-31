import { expect, test } from "vitest";
import {
  LICENSE_INTRO,
  LICENSE_SECTIONS,
  LICENSE_TITLE,
  OWN_COPYRIGHT,
} from "@/publicContent/openGameLicense";

const TITLES = [
  "Definitions:",
  "The License:",
  "Offer and Acceptance:",
  "Grant and Consideration:",
  "Representation of Authority to Contribute:",
  "Notice of License Copyright:",
  "Use of Product Identity:",
  "Identification:",
  "Updating the License:",
  "Copy of this License:",
  "Use of Contributor Credits:",
  "Inability to Comply:",
  "Termination:",
  "Reformation:",
  "COPYRIGHT NOTICE",
];

test("a licença aparece inteira, com o aviso de direitos da editora e o nosso", () => {
  expect(LICENSE_TITLE).toBe("OPEN GAME LICENSE VERSION 1.0A");
  expect(LICENSE_INTRO).toContain("is Copyright 2000 Wizards of the Coast, Inc (“Wizards”).");
  expect(LICENSE_SECTIONS.map(({ title }) => title)).toEqual(TITLES);
  expect(LICENSE_SECTIONS[0]?.paragraphs).toHaveLength(8);
  expect(LICENSE_SECTIONS[14]?.paragraphs).toEqual([
    "Open Game License v 1.0 Copyright 2000, Wizards of the Coast, Inc.",
    "Year Zero Engine © 2019 by Fria Ligan AB. Developed, authored, and edited by Tomas Härenstam.",
  ]);
  expect(OWN_COPYRIGHT).toMatch(/^Sobrevivência Zumbi, .*Copyright 2026, /);
});
