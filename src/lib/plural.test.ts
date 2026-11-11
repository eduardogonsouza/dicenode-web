import { describe, expect, it } from "vitest";
import { plural } from "./plural";

describe("plural", () => {
  it("usa o singular para um", () => {
    expect(plural(1, "quadro", "quadros")).toBe("1 quadro");
  });

  it("usa o plural para os demais, inclusive zero", () => {
    expect(plural(2, "quadro", "quadros")).toBe("2 quadros");
    expect(plural(0, "tela", "telas")).toBe("0 telas");
    expect(plural(0.5, "quadro", "quadros")).toBe("0,5 quadros");
  });

  it("trata fração como singular e usa vírgula decimal", () => {
    expect(plural(1.5, "quadro", "quadros")).toBe("1,5 quadro");
  });

  it("separa milhares com ponto", () => {
    expect(plural(1000, "cena", "cenas")).toBe("1.000 cenas");
  });
});
