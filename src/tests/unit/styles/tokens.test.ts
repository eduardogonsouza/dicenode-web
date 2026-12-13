import { describe, expect, it } from "vitest";
import base from "@/styles/base.scss?raw";
import { blend, contrastRatio } from "@/utils/color/contrast";

function rootTokens() {
  const root = /:root\s*\{([^}]*)\}/.exec(base)?.[1] ?? "";
  const tokens = new Map<string, string>();
  for (const [, name, value] of root.matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{6,8})\s*;/g)) {
    if (name && value) tokens.set(name, value.toLowerCase());
  }
  return tokens;
}

const tokens = rootTokens();

function token(name: string) {
  const value = tokens.get(name);
  if (!value) throw new Error(`${name} não está no :root do base.scss`);
  return value;
}

function luminance(hex: string) {
  return contrastRatio(hex, "#000000");
}

const tinted = (surface: string) => blend(token("--brand-soft"), token(surface));

const pairs: [string, string, () => string][] = [
  ...["--bg", "--surface", "--raised", "--hover"].flatMap(
    (surface): [string, string, () => string][] => [
      ["--text", surface, () => token(surface)],
      ["--muted", surface, () => token(surface)],
    ],
  ),
  ["--on-brand", "--brand", () => token("--brand")],
  ["--on-brand", "--brand-dark", () => token("--brand-dark")],
  ["--brand-ink", "--surface", () => token("--surface")],
  ["--brand-ink", "--raised", () => token("--raised")],
  ["--brand-ink", "--brand-soft sobre --surface", () => tinted("--surface")],
  ["--text", "--brand-soft sobre --surface", () => tinted("--surface")],
  ["--on-live", "--live", () => token("--live")],
  ["--danger", "--surface", () => token("--surface")],
  ["--danger", "--raised", () => token("--raised")],
];

describe("contraste dos tokens", () => {
  it.each(pairs)("%s sobre %s passa de 4,5:1", (foreground, _background, background) => {
    expect(contrastRatio(token(foreground), background())).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["--bg", "--surface"])("--brand sobre %s passa de 3:1 (anel de foco)", (surface) => {
    expect(contrastRatio(token("--brand"), token(surface))).toBeGreaterThanOrEqual(3);
  });

  it("hover escurece o fundo", () => {
    expect(contrastRatio(token("--hover"), "#000000")).toBeLessThan(
      contrastRatio(token("--surface"), "#000000"),
    );
    expect(contrastRatio(token("--hover-raised"), "#000000")).toBeLessThan(
      contrastRatio(token("--raised"), "#000000"),
    );
    expect(luminance(token("--brand-dark"))).toBeLessThan(luminance(token("--brand")));
  });
});
