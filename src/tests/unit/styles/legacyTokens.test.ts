import { describe, expect, it } from "vitest";

const sources = import.meta.glob<string>(["/src/**/*.{scss,ts,tsx}", "!/src/tests/**"], {
  query: "?raw",
  import: "default",
  eager: true,
});

const LEGACY = [
  "--color-desk",
  "--color-folder",
  "--color-manila",
  "--color-paper",
  "--color-ink",
  "--color-stamp",
  "--color-board",
  "--color-chalk",
  "--color-rule",
  "--radius-tab",
  "--radius-tool",
  "fieldPaperField",
  "caps-label",
  "text-transform: uppercase",
  "border-radius: 0;",
  "var(--font-type)",
  "--brand-hi",
  "--color-note-",
  "--color-cork",
  "--color-wax-red",
  "--font-hand",
];

const ALLOWED: Record<string, { file: string; reason: string }[]> = {
  "border-radius: 0;": [
    { file: "/src/styles/base.scss", reason: "reset dos controles de formulário" },
    { file: "/src/styles/archive.module.scss", reason: "moldura quadrada do token" },
    {
      file: "/src/styles/tabletop.module.scss",
      reason: "botões colados no grupo de histórico e barra compacta encostada na borda",
    },
  ],
  "var(--font-type)": [
    { file: "/src/styles/forgeEditor.module.scss", reason: "texto de documento da Forja" },
  ],
};

function hits(term: string) {
  const allowed = new Set((ALLOWED[term] ?? []).map(({ file }) => file));
  return Object.entries(sources).flatMap(([file, source]) =>
    allowed.has(file)
      ? []
      : source
          .split("\n")
          .flatMap((line, index) => (line.includes(term) ? [`${file}:${index + 1}`] : [])),
  );
}

describe("sobras do visual antigo", () => {
  it("encontra os arquivos de src", () => {
    expect(Object.keys(sources).length).toBeGreaterThan(100);
  });

  it.each(LEGACY)("ninguém usa %s", (term) => {
    expect(hits(term)).toEqual([]);
  });
});
