import type { TabletopDocument, TabletopScene, TokenEntity } from "@/types/tabletop";

const MAX_LINES = 6;

type Sides<T> = [mine: T, cloud: T];

const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);
const both = (line: string): Sides<string[]> => [[line], [line]];
const NOTHING: Sides<string[]> = [[], []];

function tokenLines(before: TokenEntity, after: TokenEntity): Sides<string[]> {
  const lines = (token: TokenEntity, other: TokenEntity) => [
    ...(token.name !== other.name ? [`Token com o nome ${token.name}`] : []),
    ...(token.hp?.current !== other.hp?.current && token.hp
      ? [`${token.name} com ${token.hp.current} PV`]
      : []),
    ...(token.bars ?? []).flatMap((bar) =>
      other.bars?.some(({ id, current }) => id === bar.id && current !== bar.current)
        ? [`${token.name} com ${bar.current} de ${bar.name}`]
        : [],
    ),
    ...(token.visible !== other.visible
      ? [`${token.name} ${token.visible ? "à vista" : "escondido"} dos jogadores`]
      : []),
    ...(token.x !== other.x || token.y !== other.y ? [`${token.name} em outro lugar`] : []),
  ];
  return [lines(before, after), lines(after, before)];
}

function newTokens(scene: TabletopScene, other: TabletopScene) {
  return scene.tokens
    .filter(({ id }) => !other.tokens.some((token) => token.id === id))
    .map(({ name }) => `${name} entrou em ${scene.name}`);
}

function openedDoors(scene: TabletopScene, other: TabletopScene) {
  const opened = scene.doors.some(
    ({ id, open }) => open && !other.doors.some((door) => door.id === id && door.open),
  );
  return opened ? [`Porta aberta em ${scene.name}`] : [];
}

function sceneLines(mine: TabletopScene, cloud: TabletopScene): Sides<string[]> {
  const parts: Sides<string[]>[] = [
    ...mine.tokens.map((token) => {
      const other = cloud.tokens.find(({ id }) => id === token.id);
      return other ? tokenLines(token, other) : NOTHING;
    }),
    [newTokens(mine, cloud), newTokens(cloud, mine)],
    same(mine.fog, cloud.fog) ? NOTHING : both(`Névoa mudada em ${mine.name}`),
    same(mine.drawings, cloud.drawings) ? NOTHING : both(`Desenhos mudados em ${mine.name}`),
    [openedDoors(mine, cloud), openedDoors(cloud, mine)],
  ];
  return [parts.flatMap(([left]) => left), parts.flatMap(([, right]) => right)];
}

function newScenes(document: TabletopDocument, other: TabletopDocument) {
  return document.scenes
    .filter(({ id }) => !other.scenes.some((scene) => scene.id === id))
    .map(({ name }) => `Cena ${name}`);
}

function shortened(lines: string[]) {
  return lines.length > MAX_LINES
    ? [...lines.slice(0, MAX_LINES - 1), `e mais ${lines.length - MAX_LINES + 1}`]
    : lines;
}

export function tableChanges(
  local: TabletopDocument,
  cloud: TabletopDocument,
): { mine: string[]; cloud: string[] } {
  const shared = local.scenes.flatMap((scene) => {
    const other = cloud.scenes.find(({ id }) => id === scene.id);
    return other ? [sceneLines(scene, other)] : [];
  });
  return {
    mine: shortened([...shared.flatMap(([left]) => left), ...newScenes(local, cloud)]),
    cloud: shortened([...shared.flatMap(([, right]) => right), ...newScenes(cloud, local)]),
  };
}
