import { expect, test } from "vitest";
import router from "@/app/router.tsx?raw";
import { systemPages } from "@/publicContent/guides";
import { readingPages } from "@/publicContent/pages";
import { shells } from "@/publicContent/shells";
import { SYSTEMS } from "@/utils/systems/systems";
import { isAppRoute } from "../../../appRoutes.js";

const paths = Array.from(router.matchAll(/path: "(\/[^"]*)"/g), (match) => match[1]!);

test("toda rota do app abre ao recarregar a página", () => {
  const known = ["/", "/sobre", ...shells.map((shell) => shell.path)];
  expect(paths.length).toBeGreaterThan(20);
  expect(paths.filter((path) => !known.includes(path) && !isAppRoute(path))).toEqual([]);

  expect(systemPages.map((page) => page.slug)).toEqual(SYSTEMS.map((system) => system.slug));
  for (const system of SYSTEMS) {
    const page = readingPages.find((item) => item.path === `/sistemas/${system.slug}`);
    expect(page?.title.trim()).toBeTruthy();
    expect(page?.description.trim()).toBeTruthy();
  }
});
