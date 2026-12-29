import { createRequire } from "node:module";
import type { IconifyJSON } from "@iconify/types";
import type { Plugin } from "vite";
import { GAME_ICON_PREFIX, PORTUGUESE } from "./src/utils/tabletop/stamps/catalog";

const ICONS_PER_CHUNK = 80;
const INDEX = "virtual:stamp-index";
const NAMES = "virtual:stamp-names";
const CHUNK = "virtual:stamp-icons/";

type Shape = [body: string, size: number];

const require = createRequire(import.meta.url);

function readSet(packageName: string, prefix: string): [string, Shape][] {
  const { icons, aliases = {}, width = 16 } = require(`${packageName}/icons.json`) as IconifyJSON;
  const shapeOf = (name: string): Shape | null => {
    const icon = icons[name];
    return icon ? [icon.body, icon.width ?? width] : null;
  };
  return [
    ...Object.keys(icons).map((name) => [name, shapeOf(name)] as const),
    ...Object.entries(aliases).map(([name, alias]) => [name, shapeOf(alias.parent)] as const),
  ].flatMap(([name, shape]) => (shape ? [[prefix + name, shape] satisfies [string, Shape]] : []));
}

function chunksOf(shapes: ReadonlyMap<string, Shape>) {
  const common = Object.keys(PORTUGUESE).filter((name) => shapes.has(name));
  const others = [...shapes.keys()].filter((name) => !(name in PORTUGUESE)).sort();
  const chunks = [common];
  for (let start = 0; start < others.length; start += ICONS_PER_CHUNK) {
    chunks.push(others.slice(start, start + ICONS_PER_CHUNK));
  }
  return chunks;
}

export function stampIcons(): Plugin {
  const shapes = new Map([
    ...readSet("@iconify-json/tabler", ""),
    ...readSet("@iconify-json/game-icons", GAME_ICON_PREFIX),
  ]);
  const chunks = chunksOf(shapes);
  const exportOf = (value: unknown) => `export default ${JSON.stringify(value)};`;

  return {
    name: "dicenode-stamp-icons",
    resolveId(id) {
      return id === INDEX || id === NAMES || id.startsWith(CHUNK) ? `\0${id}` : undefined;
    },
    load(id) {
      if (id === `\0${INDEX}`) {
        const starts = chunks.slice(1).map((names) => names[0]);
        const loaders = chunks.map((_, index) => `() => import("${CHUNK}${index}")`);
        return `export const starts = ${JSON.stringify(starts)};\nexport const loaders = [${loaders.join(",")}];`;
      }
      if (id === `\0${NAMES}`) {
        return exportOf([...shapes.keys()].join(" "));
      }
      if (id.startsWith(`\0${CHUNK}`)) {
        const names = chunks[Number(id.slice(CHUNK.length + 1))] ?? [];
        return exportOf(Object.fromEntries(names.map((name) => [name, shapes.get(name)])));
      }
      return undefined;
    },
  };
}
