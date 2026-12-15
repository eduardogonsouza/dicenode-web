import { describe, expect, it } from "vitest";
import { initials } from "@/utils/format";

describe("initials", () => {
  it("pula artigos e preposições", () => {
    expect(initials("O Segredo na Floresta")).toBe("SF");
    expect(initials("Sangue nas Trilhas")).toBe("ST");
  });

  it("usa as duas primeiras letras de uma palavra só", () => {
    expect(initials("Arthur")).toBe("AR");
  });

  it("não fica vazio quando o nome só tem palavras pequenas", () => {
    expect(initials("O A")).toBe("OA");
  });
});
