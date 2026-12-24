import { describe, expect, it } from "vitest";
import {
  damageTaken,
  damageTypeIn,
  defenseAgainst,
  readDefenses,
} from "@/utils/tabletop/model/targetDamage";

describe("dano no alvo", () => {
  const defenses = readDefenses(
    "Balístico, corte 10, Paranormal 5, imune a Morte e Medo, vulnerável a Energia, Fogo",
  );

  it("lê resistências, imunidades e vulnerabilidades escritas à mão", () => {
    expect(defenseAgainst(defenses, "Balístico").resistance).toBe(10);
    expect(defenseAgainst(defenses, "Sangue").resistance).toBe(5);
    expect(defenseAgainst(defenses, "Medo")).toMatchObject({ resistance: 0, immune: true });
    expect(defenseAgainst(defenses, "Fogo").vulnerable).toBe(true);
    expect(defenseAgainst(defenses, "Impacto").resistance).toBe(0);
    expect(defenseAgainst(readDefenses("resistência a dano 5"), "").resistance).toBe(5);
  });

  it("tira a metade antes da resistência e nunca cura", () => {
    expect(damageTaken(14, "inteiro", 5)).toBe(9);
    expect(damageTaken(25, "metade", 2)).toBe(10);
    expect(damageTaken(4, "metade", 5)).toBe(0);
    expect(damageTaken(14, "nada", 0)).toBe(0);
  });

  it("acha o tipo no texto do ataque", () => {
    expect(damageTypeIn("2d6+4 corte")).toBe("Corte");
    expect(damageTypeIn("2d6")).toBe("");
  });
});
