import { describe, expect, it } from "vitest";
import { describePasswordProblem } from "./password";

describe("describePasswordProblem", () => {
  it("accepts a long password with letters and numbers", () => {
    expect(describePasswordProblem("mansao-abandonada-7", "mansao-abandonada-7")).toBeNull();
  });

  it("asks for at least 12 characters", () => {
    expect(describePasswordProblem("curta123")).toMatch(/12 caracteres/);
  });

  it("measures the 72 byte limit like bcrypt does", () => {
    expect(describePasswordProblem(`${"ç".repeat(36)}1`)).toMatch(/longa demais/);
    expect(describePasswordProblem(`${"a".repeat(70)}12`)).toBeNull();
  });

  it("asks for letters and numbers together", () => {
    expect(describePasswordProblem("somente-letras-aqui")).toMatch(/letras e números/);
    expect(describePasswordProblem("1234567890123")).toMatch(/letras e números/);
  });

  it("checks the confirmation", () => {
    expect(describePasswordProblem("mansao-abandonada-7", "outra")).toMatch(/não são iguais/);
  });
});
