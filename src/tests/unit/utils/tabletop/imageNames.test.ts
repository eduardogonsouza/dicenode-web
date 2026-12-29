import { expect, it } from "vitest";
import { cleanImageName } from "@/utils/tabletop/editor/imageNames";

it.each([
  ["porteiro_do-hospital.png", "Porteiro do hospital"],
  ["  médico   chefe .jpeg", "Médico chefe"],
  ["IMG_20240102_enfermeira.jpg", "Enfermeira"],
  ["guarda 2 (1).webp", "Guarda 2"],
  ["IMG_1234.jpg", "IMG 1234"],
  ["Dr. Silva.png", "Dr. Silva"],
  ["___.png", "Imagem"],
])("limpa %s", (file, name) => {
  expect(cleanImageName(file)).toBe(name);
});
