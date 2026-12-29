import { hashKey } from "@tanstack/react-query";

export interface CreatureFields {
  name: string;
  data: Record<string, unknown>;
  notes: string;
}

const same = (left: unknown, right: unknown) =>
  left === right || hashKey([left]) === hashKey([right]);

export function mergeCreature(
  base: CreatureFields,
  local: CreatureFields,
  remote: CreatureFields,
): CreatureFields {
  const keys = new Set([base, local, remote].flatMap(({ data }) => Object.keys(data)));
  const data = Object.fromEntries(
    [...keys].flatMap((key) => {
      const untouched = same(base.data[key], local.data[key]);
      const value = untouched ? remote.data[key] : local.data[key];
      return value === undefined ? [] : [[key, value]];
    }),
  );
  const renamedElsewhere = local.name.trim() === base.name && remote.name !== base.name;
  return {
    name: renamedElsewhere ? remote.name : local.name,
    data,
    notes: local.notes === base.notes ? remote.notes : local.notes,
  };
}

export function receiveCreature(
  base: CreatureFields,
  saved: CreatureFields,
  draft: CreatureFields,
  remote: CreatureFields,
) {
  const received = mergeCreature(base, saved, remote);
  return {
    saved: received,
    draft: draft === saved ? received : mergeCreature(saved, draft, received),
  };
}
