import { useMemo, useState } from "react";
import type { OrdemCatalog } from "@/types/ordem";
import {
  bringable,
  dropAbility,
  freshName,
  gainLabel,
  moveGain,
  placeGain,
  placeTrailAbility,
  removeGain,
  renameAbility,
  RULE_GAINS,
  stepNex,
  storedGain,
  TRAIL_NEX,
  unplaced,
} from "@/utils/campaigns/homebrew/abilityBank";
import { BringAbilityDialog } from "./BringAbilityDialog";
import type { SetValue } from "@/components/FormControls";
import {
  readAbilities,
  readNexTable,
  writeList,
  type AbilityRow,
  type NexRow,
} from "@/utils/campaigns/homebrew/homebrewLists";
import { NexGroups, type GroupItem, type NexGroup } from "./NexGroups";

interface AbilityBoardProps {
  mode: "class" | "trail";
  values: Record<string, string>;
  onSet: SetValue;
  catalog: OrdemCatalog;
}

const UNPLACED = "sem-nex";

export function AbilityBoard({ mode, values, onSet, catalog }: AbilityBoardProps) {
  const ownName = values.name ?? "";
  const abilities = readAbilities(values.abilities);
  const rows: NexRow[] =
    mode === "class"
      ? readNexTable(values.nexTable)
      : TRAIL_NEX.map((nex) => ({
          nex,
          gains: abilities.filter((ability) => ability.nex === nex).map((ability) => ability.name),
        }));
  const nexList = rows.map((row) => row.nex);
  const [open, setOpen] = useState<string | null>(() =>
    String(rows.find((row) => row.gains.length > 0)?.nex ?? rows[0]?.nex ?? ""),
  );
  const [editing, setEditing] = useState<number | null>(null);
  const [bringTo, setBringTo] = useState<number | null>(null);
  const sources = useMemo(() => bringable(catalog, ownName), [catalog, ownName]);

  const saveAbilities = (next: AbilityRow[]) => onSet("abilities", writeList(next));
  const saveRows = (next: NexRow[]) => onSet("nexTable", writeList(next));

  const placeIn = (nex: number, name: string, list: AbilityRow[] = abilities) => {
    if (mode === "trail") return saveAbilities(placeTrailAbility(list, name, nex));
    if (list !== abilities) saveAbilities(list);
    saveRows(placeGain(rows, nex, storedGain(name, ownName)));
  };
  const addAbility = (nex: number, ability: { name: string; description: string }) => {
    const list = [...abilities, { ...ability, nex: 0 }];
    placeIn(nex, ability.name, list);
    return list.length - 1;
  };

  const abilityEdit = (index: number): GroupItem["edit"] => ({
    open: editing === index,
    toggle: () => setEditing(editing === index ? null : index),
    description: abilities[index]?.description ?? "",
    onName: (name) => {
      const next = renameAbility(abilities, rows, index, name);
      saveAbilities(next.abilities);
      if (mode === "class") saveRows(next.rows);
    },
    onDescription: (description) =>
      saveAbilities(
        abilities.map((ability, at) => (at === index ? { ...ability, description } : ability)),
      ),
  });

  const shiftTo = (row: NexRow, index: number, gain: string, to: number | null) =>
    to === null
      ? null
      : () =>
          mode === "class"
            ? saveRows(moveGain(rows, row.nex, index, to))
            : saveAbilities(placeTrailAbility(abilities, gain, to));

  const itemsOf = (row: NexRow): GroupItem[] =>
    row.gains.map((gain, index) => {
      const abilityIndex = abilities.findIndex((ability) => ability.name === gain);
      return {
        key: `${row.nex}-${index}`,
        name: abilityIndex >= 0 ? gain : gainLabel(gain),
        kind: abilityIndex >= 0 ? "habilidade" : "regra",
        where: `${row.nex}%`,
        earlier: shiftTo(row, index, gain, stepNex(nexList, row.nex, -1)),
        later: shiftTo(row, index, gain, stepNex(nexList, row.nex, 1)),
        remove: () =>
          mode === "class"
            ? saveRows(removeGain(rows, row.nex, index))
            : saveAbilities(placeTrailAbility(abilities, gain, 0)),
        edit: abilityIndex >= 0 ? abilityEdit(abilityIndex) : null,
      };
    });

  const addersOf = (row: NexRow) => {
    if (mode === "trail" && row.gains.length > 0) return [];
    const available = abilities.filter(
      (ability) =>
        ability.name.trim() &&
        !row.gains.includes(ability.name) &&
        (mode === "class" || ability.nex === 0),
    );
    return [
      ...available.map((ability) => ({
        label: ability.name,
        onAdd: () => placeIn(row.nex, ability.name),
      })),
      ...(mode === "class"
        ? RULE_GAINS.map((gain) => ({ label: gain, onAdd: () => placeIn(row.nex, gain) }))
        : []),
      {
        label: mode === "class" ? "Trazer de outra classe" : "Trazer de outra trilha",
        onAdd: () => setBringTo(row.nex),
      },
      {
        label: "Escrever uma nova",
        onAdd: () =>
          setEditing(addAbility(row.nex, { name: freshName(abilities), description: "" })),
      },
    ];
  };

  const loose =
    mode === "class" ? unplaced(abilities, rows) : abilities.filter((ability) => ability.nex === 0);
  const looseGroup: NexGroup = {
    key: UNPLACED,
    title: "Sem NEX",
    adders: [],
    items: loose.map((ability) => {
      const index = abilities.indexOf(ability);
      return {
        key: `${UNPLACED}-${index}`,
        name: ability.name || "Sem nome",
        kind: "habilidade",
        where: "Sem NEX",
        earlier: null,
        later: null,
        remove: () => saveAbilities(dropAbility(abilities, rows, index).abilities),
        edit: abilityEdit(index),
      };
    }),
  };
  const groups: NexGroup[] = [
    ...rows.map((row) => ({
      key: String(row.nex),
      title: `${row.nex}%`,
      items: itemsOf(row),
      adders: addersOf(row),
    })),
    ...(loose.length > 0 ? [looseGroup] : []),
  ];

  return (
    <>
      <NexGroups
        title="O que o agente ganha · abra um NEX para mexer"
        groups={groups}
        open={open}
        onOpen={setOpen}
      />
      <BringAbilityDialog
        open={bringTo !== null}
        onOpenChange={(next) => !next && setBringTo(null)}
        abilities={sources}
        bankNames={abilities.map((ability) => ability.name)}
        target={ownName.trim() || (mode === "class" ? "esta classe" : "esta trilha")}
        onBring={(ability) => bringTo !== null && addAbility(bringTo, ability)}
      />
    </>
  );
}
