import { describe, expect, it } from "vitest";
import { applyBarsDiff, barValues, capBars, normalizeBlockSheet } from "@/utils/systems/blockSheet";
import { newFreeSheet } from "@/utils/systems/free/schema";
import { blockSystemOf, isOrdem, systemNamed, systemOf, SYSTEMS } from "@/utils/systems/systems";
import { mergeVitalsDiff, needsOwnRequest } from "@/utils/characters/vitalsDiff";

const bar = (id: string, max = 10) => ({ id, name: id, max });

describe("ficha de blocos", () => {
  it("aceita entrada vazia", () => {
    for (const raw of [undefined, null, {}, [], "texto"]) {
      expect(normalizeBlockSheet(raw)).toEqual({
        data: {
          v: 1,
          bars: [],
          numbers: [],
          rolls: [],
          notes: "",
          vitals: {},
          tempVitals: {},
          conditions: [],
          tokenAssetId: null,
          tokenVariantAssetIds: [],
          tokenVariants: [],
        },
        readOnly: false,
      });
    }
  });

  it("fica com 6 barras e uma por id", () => {
    const many = Array.from({ length: 7 }, (_, index) => bar(`barra-${index}`));
    expect(normalizeBlockSheet({ bars: many }).data.bars).toHaveLength(6);
    const repeated = normalizeBlockSheet({ bars: [bar("vida", 8), bar("vida", 3), bar("mana")] });
    expect(repeated.data.bars.map(({ id, max }) => [id, max])).toEqual([
      ["vida", 8],
      ["mana", 10],
    ]);
  });

  it("parte do máximo quando falta o valor e nunca passa dele", () => {
    const { data } = normalizeBlockSheet({
      bars: [bar("vida", 12), bar("mana", 8), bar("folego", 5)],
      vitals: { mana: 30, folego: 2 },
      tempVitals: { folego: 3 },
    });
    expect(barValues(data).map(({ id, current, temp }) => [id, current, temp])).toEqual([
      ["vida", 12, 0],
      ["mana", 8, 0],
      ["folego", 2, 3],
    ]);
  });

  it("não edita ficha de versão mais nova", () => {
    expect(normalizeBlockSheet({ v: 3, bars: [bar("vida")] }).readOnly).toBe(true);
  });

  it("gasta o temporário antes e não cura acima do máximo", () => {
    const sheet = { ...newFreeSheet(), tempVitals: { vida: 4 } };
    const hurt = applyBarsDiff(sheet, { bars: { vida: -6 } });
    expect(barValues(hurt)[0]).toMatchObject({ current: 8, temp: 0 });
    expect(capBars(hurt, { bars: { vida: 5 } })).toEqual({ bars: { vida: 2 } });
    expect(capBars(sheet, { bars: { vida: 5 } })).toEqual({});
    expect(applyBarsDiff(sheet, { bars: { sumiu: -1 } })).toEqual(sheet);
  });
});

describe("mudanças de barra na fila de envio", () => {
  it("soma as mudanças e fica com o último temporário", () => {
    expect(mergeVitalsDiff({ bars: { vida: -3 } }, { bars: { vida: -2, mana: 1 } })).toEqual({
      bars: { vida: -5, mana: 1 },
    });
    expect(mergeVitalsDiff({ bars: { vida: -3 } }, { bars: { vida: 3 } })).toEqual({});
    expect(mergeVitalsDiff({ tempBars: { vida: 3 } }, { tempBars: { vida: 1 } })).toEqual({
      tempBars: { vida: 1 },
    });
  });

  it("separa o pedido quando o sinal muda ou chega temporário", () => {
    expect(needsOwnRequest({ bars: { vida: -3 } }, { bars: { vida: 1 } })).toBe(true);
    expect(needsOwnRequest({ bars: { vida: -3 } }, { tempBars: { vida: 1 } })).toBe(true);
    expect(needsOwnRequest({ bars: { vida: -3 } }, { bars: { mana: 1 } })).toBe(false);
  });
});

describe("sistemas", () => {
  it("reconhece o nome antigo de Ordem e recusa o que não existe", () => {
    expect(isOrdem("ordem")).toBe(true);
    expect(isOrdem("ordem-paranormal")).toBe(true);
    expect(isOrdem("livre")).toBe(false);
    expect(systemOf("livre")?.name).toBe("Livre");
    expect(systemOf("outro")).toBeUndefined();
  });

  it("lista os quatro na ordem da tela de escolha", () => {
    expect(SYSTEMS.map(({ name }) => name)).toEqual([
      "Ordem Paranormal",
      "Fantasia medieval",
      "Sobrevivência Zumbi",
      "Livre",
    ]);
  });

  it("acha pelo slug, pelo nome e pelo nome antigo", () => {
    expect(systemNamed("fantasia-5e")?.slug).toBe("fantasia-5e");
    expect(systemNamed("fantasia medieval")?.slug).toBe("fantasia-5e");
    expect(systemNamed("Fantasia 5E")?.slug).toBe("fantasia-5e");
    expect(systemNamed("outro")).toBeUndefined();
  });

  it("trata sistema desconhecido como ficha livre", () => {
    expect(blockSystemOf("sobrevivencia-zumbi")).toBe("sobrevivencia-zumbi");
    expect(blockSystemOf("outro")).toBe("livre");
  });
});
