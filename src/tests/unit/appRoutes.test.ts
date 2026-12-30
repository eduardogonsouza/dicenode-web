import { expect, test } from "vitest";
import router from "@/app/router.tsx?raw";
import { shells } from "@/publicContent/shells";
import { isAppRoute } from "../../../appRoutes.js";

const paths = Array.from(router.matchAll(/path: "(\/[^"]*)"/g), (match) => match[1]!);

test("toda rota do app abre ao recarregar a página", () => {
  const known = ["/", "/sobre", ...shells.map((shell) => shell.path)];
  expect(paths.length).toBeGreaterThan(20);
  expect(paths.filter((path) => !known.includes(path) && !isAppRoute(path))).toEqual([]);
});

test("endereço inventado não é rota do app", () => {
  for (const path of ["/nada-aqui", "/guias/nada", "/campanhas-falsas"])
    expect(isAppRoute(path)).toBe(false);
});
