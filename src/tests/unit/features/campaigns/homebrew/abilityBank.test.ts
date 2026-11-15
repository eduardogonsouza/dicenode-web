import { describe, expect, it } from "vitest";
import type { CatalogEntry, OrdemCatalog } from "@/types/ordem";
import {
  bringable,
  dropAbility,
  freshName,
  gainLabel,
  moveGain,
  placeGain,
  placeTrailAbility,
  renameAbility,
  stepNex,
  storedGain,
  unplaced,
} from "@/utils/campaigns/homebrew/abilityBank";
import { homebrewData, homebrewValues } from "@/utils/campaigns/homebrew/homebrew";
import { startingValues } from "@/utils/campaigns/homebrew/homebrewDefaults";

const golpe = { name: "Golpe", description: "fere", nex: 0 };
const rows = [
  { nex: 5, gains: ["Golpe"] },
  { nex: 50, gains: ["Golpe", "Aumento de atributo"] },
];

describe("abilityBank", () => {
  it("stores and shows the power slot with the class name", () => {
    expect(storedGain("Vaga de poder", "Faroleiro")).toBe("Poder de faroleiro");
    expect(storedGain("Grau de treinamento", "Faroleiro")).toBe("Grau de treinamento");
    expect(gainLabel("Poder de faroleiro")).toBe("Vaga de poder");
  });

  it("places a gain once per row", () => {
    const once = placeGain(rows, 5, "Golpe");
    expect(once.find((row) => row.nex === 5)?.gains).toEqual(["Golpe"]);
  });

  it("renames and drops an ability everywhere it is placed", () => {
    const renamed = renameAbility([golpe], rows, 0, "Golpe do farol");
    expect(renamed.abilities[0]?.name).toBe("Golpe do farol");
    expect(renamed.rows.map((row) => row.gains[0])).toEqual(["Golpe do farol", "Golpe do farol"]);
    const dropped = dropAbility([golpe], rows, 0);
    expect(dropped.abilities).toEqual([]);
    expect(dropped.rows.flatMap((row) => row.gains)).toEqual(["Aumento de atributo"]);
  });

  it("gives each trail NEX one ability", () => {
    const placed = placeTrailAbility(
      [
        { name: "Eco", description: "", nex: 40 },
        { name: "Grito", description: "", nex: 0 },
      ],
      "Grito",
      40,
    );
    expect(placed.map((ability) => ability.nex)).toEqual([0, 40]);
    const swapped = placeTrailAbility(
      [
        { name: "Eco", description: "", nex: 40 },
        { name: "Grito", description: "", nex: 65 },
      ],
      "Grito",
      40,
    );
    expect(swapped.map((ability) => ability.nex)).toEqual([65, 40]);
  });

  it("steps between NEX and moves a gain without repeating it", () => {
    expect(stepNex([5, 10, 15], 10, 1)).toBe(15);
    expect(stepNex([5, 10, 15], 15, 1)).toBeNull();
    expect(stepNex([5, 10, 15], 5, -1)).toBeNull();
    const moved = moveGain(rows, 5, 0, 50);
    expect(moved.map((row) => row.gains)).toEqual([[], ["Golpe", "Aumento de atributo"]]);
  });

  it("names a new ability once", () => {
    expect(freshName([golpe])).toBe("Nova habilidade");
    expect(freshName([{ ...golpe, name: "Nova habilidade" }])).toBe("Nova habilidade 2");
  });

  it("finds abilities that are in no NEX", () => {
    const vigilia = { name: "Vigília", description: "", nex: 0 };
    expect(unplaced([golpe, vigilia], rows)).toEqual([vigilia]);
  });

  it("lists abilities from classes and trails except the one in edition", () => {
    const klass = (name: string, source: string) => ({
      name,
      source,
      abilities: [{ name: `Golpe de ${name}`, description: "x" }],
    });
    const catalog = {
      classes: [klass("Guardião", "campanha"), klass("Faroleiro", "livro")],
      trails: [],
    } as unknown as Pick<OrdemCatalog, "classes" | "trails">;
    expect(bringable(catalog, "Faroleiro")).toEqual([
      {
        name: "Golpe de Guardião",
        description: "x",
        from: "Guardião",
        kind: "class",
        homebrew: true,
      },
    ]);
  });
});

describe("class PD", () => {
  it("starts a new class with PD and keeps an old one without it", () => {
    const fresh = homebrewData(startingValues("class", { name: "Faroleiro" }));
    expect(fresh.data.pd).toMatchObject({ base: 6, perNex: 3, attribute: "pre" });
    const old: CatalogEntry = {
      id: "c",
      kind: "class",
      slug: "c",
      name: "Velha",
      source: "campanha",
      ownerId: null,
      campaignId: "c1",
      data: { pv: { base: 20, perNex: 4, attribute: "vig" }, pd: null },
    };
    expect(startingValues("class", homebrewValues(old))).toMatchObject({
      pvBase: "20",
      pdBase: "6",
    });
  });
});
