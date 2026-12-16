import { describe, expect, it } from "vitest";
import tailwindCss from "@/styles/tailwind.css?raw";

function enclosingAtRules(css: string, snippet: string) {
  const position = css.indexOf(snippet);
  expect(position, snippet).toBeGreaterThan(-1);
  const open: string[] = [];
  let start = 0;
  for (let index = 0; index < position; index++) {
    const char = css[index];
    if (char === "{") {
      open.push(css.slice(start, index).trim());
      start = index + 1;
    } else if (char === "}") {
      open.pop();
      start = index + 1;
    } else if (char === ";") {
      start = index + 1;
    }
  }
  return open.filter((rule) => rule.startsWith("@"));
}

const layerOf = (css: string, snippet: string) =>
  enclosingAtRules(css, snippet).find((rule) => rule.startsWith("@layer")) ?? null;

describe("camadas do tailwind.css", () => {
  it("põe os mínimos de toque em base, para o utilitário do componente vencer", () => {
    expect(layerOf(tailwindCss, ':where(button:not([role="switch"]))')).toBe("@layer base");
    expect(layerOf(tailwindCss, ":where(input[type=\"range\"])")).toBe("@layer base");
    expect(layerOf(tailwindCss, "appearance: base-select")).toBe("@layer base");
  });

  it("deixa o 16px dos campos no toque fora de camada, para só um utilitário com ! sobrescrever", () => {
    expect(layerOf(tailwindCss, "font-size: var(--text-control) !important")).toBeNull();
  });
});
