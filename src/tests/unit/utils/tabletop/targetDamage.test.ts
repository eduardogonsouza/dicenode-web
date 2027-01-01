import { describe, expect, it } from "vitest";
import type { Creature } from "@/types/archive";
import { serializeDoc } from "@/utils/richDoc";
import { DAMAGE } from "@/utils/tabletop/model/damageRules";
import { damageTaken } from "@/utils/tabletop/model/targetDamage";

const creature = (data: Record<string, unknown>, notes: string | null = null) =>
  ({ data, notes }) as Creature;

function hit(system: keyof typeof DAMAGE, target: Creature, type: string, amount: number) {
  const { defensesOf, suggest } = DAMAGE[system];
  const { portion, resistance, reasons } = suggest(defensesOf(undefined, target), type);
  return { taken: damageTaken(amount, portion, resistance), portion, reasons };
}

describe("dano no alvo", () => {
  it("calcula do jeito de cada sistema, diz o motivo e nunca cura", () => {
    expect(damageTaken(14, "inteiro", 5)).toBe(9);
    expect(damageTaken(25, "metade", 2)).toBe(10);
    expect(damageTaken(4, "metade", 5)).toBe(0);
    expect(damageTaken(14, "nada", 0)).toBe(0);

    const ghost = creature({ resistencias: "Morte 10. Imune a Sangue. Vulnerável a Energia" });
    expect(hit("ordem-paranormal", ghost, "Morte", 15)).toMatchObject({ taken: 5, reasons: [] });
    expect(hit("ordem-paranormal", ghost, "Sangue", 15)).toMatchObject({
      taken: 0,
      reasons: ["Imune a Sangue"],
    });
    expect(hit("ordem-paranormal", ghost, "Energia", 15)).toMatchObject({
      taken: 15,
      reasons: ["Vulnerável a Energia"],
    });

    const imp = creature({
      defenses: {
        resistant: ["fogo", "frio"],
        immune: ["venenoso"],
        vulnerable: ["fogo", "ácido"],
      },
    });
    expect(hit("fantasia-5e", imp, "frio", 15)).toEqual({
      taken: 7,
      portion: "metade",
      reasons: ["Resistente a frio"],
    });
    expect(hit("fantasia-5e", imp, "ácido", 15).taken).toBe(30);
    expect(hit("fantasia-5e", imp, "venenoso", 15)).toMatchObject({
      taken: 0,
      reasons: ["Imune a dano venenoso"],
    });
    expect(hit("fantasia-5e", imp, "fogo", 15)).toMatchObject({
      taken: 14,
      reasons: ["Resistente a fogo", "Vulnerável a fogo"],
    });
    expect(hit("fantasia-5e", imp, "", 15)).toMatchObject({ taken: 15, reasons: [] });

    const line = (title: string, text: string) => ({
      type: "paragraph",
      content: [{ type: "text", text: `${title}. ${text}`, styles: {} }],
    });
    const old = creature(
      {},
      serializeDoc([
        line("Vulnerabilidades", "fogo, dano perfurante de armas de prata"),
        line("Resistências a dano", "elétrico, tipo escolhido em Origem Dracônica"),
        line("Imunidades a dano", "veneno"),
        line("Imunidades a condições", "Envenenado"),
      ]),
    );
    expect(hit("fantasia-5e", old, "fogo", 15).taken).toBe(30);
    expect(hit("fantasia-5e", old, "elétrico", 15).taken).toBe(7);
    expect(hit("fantasia-5e", old, "venenoso", 15).taken).toBe(0);
    expect(hit("fantasia-5e", old, "perfurante", 15).taken).toBe(15);
    expect(hit("sobrevivencia-zumbi", imp, "fogo", 15)).toMatchObject({ taken: 15, reasons: [] });

    const { typeIn } = DAMAGE["fantasia-5e"];
    expect(typeIn({ label: "Espada de Fogo: cortante" })).toBe("cortante");
    expect(typeIn({ label: "Sopro: de energia, se falhar" })).toBe("energético");
    expect(typeIn({ label: "Mordida: veneno" })).toBe("venenoso");
    expect(DAMAGE["ordem-paranormal"].typeIn({ label: "Garra de fogo" })).toBe("");
  });
});
