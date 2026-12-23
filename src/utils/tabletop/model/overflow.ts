import type { TabletopDocument, TabletopScene } from "@/types/tabletop";
import {
  MAX_AREA_TEMPLATES,
  MAX_AUDIO_LIBRARY_ITEMS,
  MAX_DOORS,
  MAX_DRAWING_STROKES,
  MAX_FOG_STROKES,
  MAX_LIBRARY_ITEMS,
  MAX_OBJECTS,
  MAX_SCENES,
  MAX_TOKENS,
} from "./limits";

const amount = (limit: number) => limit.toLocaleString("pt-BR");

interface Limit<T> {
  count: (source: T) => number;
  max: number;
  notice: string;
}

const TABLE_LIMITS: Limit<TabletopDocument>[] = [
  {
    count: ({ scenes }) => scenes.length,
    max: MAX_SCENES,
    notice: `A mesa já tem ${amount(MAX_SCENES)} cenas. Apague uma para pôr outra.`,
  },
  {
    count: ({ tokenLibrary }) => tokenLibrary.length,
    max: MAX_LIBRARY_ITEMS,
    notice: `A biblioteca aceita até ${amount(MAX_LIBRARY_ITEMS)} tokens. Tire alguns para pôr outros.`,
  },
  {
    count: ({ objectLibrary }) => objectLibrary.length,
    max: MAX_LIBRARY_ITEMS,
    notice: `A biblioteca aceita até ${amount(MAX_LIBRARY_ITEMS)} objetos. Tire alguns para pôr outros.`,
  },
  {
    count: ({ audioLibrary }) => audioLibrary.length,
    max: MAX_AUDIO_LIBRARY_ITEMS,
    notice: `A lista aceita até ${amount(MAX_AUDIO_LIBRARY_ITEMS)} sons. Tire alguns para pôr outros.`,
  },
];

const SCENE_LIMITS: Limit<TabletopScene>[] = [
  {
    count: ({ tokens }) => tokens.length,
    max: MAX_TOKENS,
    notice: `A cena aceita até ${amount(MAX_TOKENS)} tokens. Apague alguns para pôr outros.`,
  },
  {
    count: ({ objects }) => objects.length,
    max: MAX_OBJECTS,
    notice: `A cena aceita até ${amount(MAX_OBJECTS)} objetos e marcas. Apague alguns para pôr outros.`,
  },
  {
    count: ({ drawings }) => drawings.length,
    max: MAX_DRAWING_STROKES,
    notice: `A cena aceita até ${amount(MAX_DRAWING_STROKES)} traços. Apague alguns desenhos para continuar.`,
  },
  {
    count: ({ fog }) => fog.strokes.length,
    max: MAX_FOG_STROKES,
    notice: `A névoa desta cena chegou a ${amount(MAX_FOG_STROKES)} traços. Limpe ou cubra tudo para continuar.`,
  },
  {
    count: ({ doors }) => doors.length,
    max: MAX_DOORS,
    notice: `A cena aceita até ${amount(MAX_DOORS)} portas. Apague uma para pôr outra.`,
  },
  {
    count: ({ templates }) => templates.length,
    max: MAX_AREA_TEMPLATES,
    notice: `A cena aceita até ${amount(MAX_AREA_TEMPLATES)} áreas. Apague uma para pôr outra.`,
  },
];

function passedLimit<T>(limits: Limit<T>[], before: T | undefined, after: T) {
  return limits.find(
    ({ count, max }) => count(after) > max && count(after) > (before ? count(before) : 0),
  );
}

export function overflowNotice(before: TabletopDocument, after: TabletopDocument): string | null {
  const table = passedLimit(TABLE_LIMITS, before, after);
  if (table) {
    return table.notice;
  }
  const known = new Map(before.scenes.map((scene) => [scene.id, scene]));
  for (const scene of after.scenes) {
    const previous = known.get(scene.id);
    const passed = previous === scene ? undefined : passedLimit(SCENE_LIMITS, previous, scene);
    if (passed) {
      return passed.notice;
    }
  }
  return null;
}
