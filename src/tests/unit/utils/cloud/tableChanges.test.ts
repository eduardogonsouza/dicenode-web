import { describe, expect, it } from "vitest";
import { tableChanges } from "@/utils/cloud/tableChanges";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";

const token = (id: string, name: string, extra = {}) => ({ id, name, x: 10, y: 10, ...extra });
const table = (scene = {}, others: object[] = []) =>
  normalizeTabletopDocument({
    version: 3,
    scenes: [{ id: "s1", name: "Porão", tokens: [token("t1", "Lia")], ...scene }, ...others],
  });

describe("tableChanges", () => {
  it("versões iguais não têm nada a mostrar", () => {
    expect(tableChanges(table(), table())).toEqual({ mine: [], cloud: [] });
  });

  it("diz quem entrou e com quantos PV cada um está", () => {
    const mine = table({ tokens: [token("t1", "Lia", { hp: { current: 12, max: 20 } })] });
    const cloud = table({
      tokens: [token("t1", "Lia", { hp: { current: 20, max: 20 } }), token("t2", "Vulto")],
    });
    expect(tableChanges(mine, cloud)).toEqual({
      mine: ["Lia com 12 PV"],
      cloud: ["Lia com 20 PV", "Vulto entrou em Porão"],
    });
  });

  it("aponta névoa, desenhos, portas e cenas", () => {
    const door = {
      id: "d1",
      points: [
        { x: 0, y: 0 },
        { x: 50, y: 0 },
      ],
    };
    const mine = table({ doors: [{ ...door, open: true }], fog: { baseHidden: true } }, [
      { id: "s2", name: "Sótão" },
    ]);
    const cloud = table({
      doors: [{ ...door, open: false }],
      drawings: [
        {
          id: "r1",
          points: [
            { x: 0, y: 0 },
            { x: 9, y: 9 },
          ],
        },
      ],
    });
    const changes = tableChanges(mine, cloud);
    expect(changes.mine).toEqual([
      "Névoa mudada em Porão",
      "Desenhos mudados em Porão",
      "Porta aberta em Porão",
      "Cena Sótão",
    ]);
    expect(changes.cloud).toEqual(["Névoa mudada em Porão", "Desenhos mudados em Porão"]);
  });

  it("mais de seis frases viram cinco e o resto contado", () => {
    const crowd = Array.from({ length: 8 }, (_, index) => token(`n${index}`, `Cultista ${index}`));
    const { cloud } = tableChanges(table(), table({ tokens: [token("t1", "Lia"), ...crowd] }));
    expect(cloud).toHaveLength(6);
    expect(cloud.at(-1)).toBe("e mais 3");
  });
});
