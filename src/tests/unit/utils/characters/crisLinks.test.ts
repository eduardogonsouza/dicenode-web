import { expect, it } from "vitest";
import { crisLinks } from "@/utils/characters/crisLinks";

const first = "AbCdEfGhIjKlMnOpQrSt";
const second = "ZbCdEfGhIjKlMnOpQrSt";

it("separa os links por linha, espaço ou vírgula", () => {
  const base = "https://crisordemparanormal.com/agente/";
  expect(crisLinks(`${base}${first}\r\n\n ${base}${second}, errado`)).toEqual([
    `${base}${first}`,
    `${base}${second}`,
    "errado",
  ]);
  expect(crisLinks("  \n ")).toEqual([]);
});

it("não repete a mesma ficha escrita de jeitos diferentes", () => {
  expect(
    crisLinks(
      `${first}\nhttps://crisordemparanormal.com/agente/${first}?aba=1\ncrisordemparanormal.com/agente/stream/pv/${first}/`,
    ),
  ).toHaveLength(1);
});
