import { describe, expect, it } from "vitest";

const sources = import.meta.glob<string>(
  ["/src/components/**/*.{ts,tsx}", "/src/screens/**/*.{ts,tsx}", "/src/app/**/*.{ts,tsx}"],
  {
    query: "?raw",
    import: "default",
    eager: true,
  },
);

const BUILT_VARIANT = /\$\{[^}]+\}:[a-z[-]/;

describe("classes do Tailwind", () => {
  it("são escritas por extenso, nunca montadas com interpolação antes de uma variante", () => {
    const offenders = Object.entries(sources).flatMap(([file, text]) =>
      text
        .split("\n")
        .map((line, index) => ({ line, index }))
        .filter(({ line }) => BUILT_VARIANT.test(line))
        .map(({ index }) => `${file}:${index + 1}`),
    );
    expect(offenders).toEqual([]);
  });

  it("não juntam o atalho [font:…] com tabular-nums na mesma condição", () => {
    const TABULAR = "tabular-nums";
    const offenders = Object.entries(sources).flatMap(([file, text]) =>
      (text.match(/"[^"\n]*"|`[^`\n]*`/g) ?? []).flatMap((literal) => {
        const classes = literal.slice(1, -1).split(/\s+/);
        return classes
          .filter((name) => name.endsWith(TABULAR))
          .map((name) => name.slice(0, -TABULAR.length))
          .filter((variant) => classes.some((name) => name.startsWith(`${variant}[font:`)))
          .map((variant) => `${file}: ${variant}${TABULAR}`);
      }),
    );
    expect(offenders).toEqual([]);
  });
});
