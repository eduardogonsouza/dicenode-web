import { useState } from "react";
import { Button } from "@/components/Button";
import { Dialog, DialogActions } from "@/components/Dialog";
import { Count, Drop, Pick, Select, type FormValues } from "@/components/FormControls";
import { toastUndo } from "@/components/Toaster";
import { readCount } from "@/components/CreateForm";
import { plural } from "@/utils/format";
import { RESISTANCE_TYPES } from "@/utils/characters/defenses";
import { applyDamages } from "@/utils/tabletop/model/entities";
import { isOrdem } from "@/utils/systems/systems";
import { barsOf, poolOf, sheetOf } from "@/utils/tabletop/model/linkedVitals";
import {
  creatureDefenses,
  damageTaken,
  defenseAgainst,
  sheetDefenses,
  type DamagePortion,
} from "@/utils/tabletop/model/targetDamage";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import type { Creature } from "@/types/archive";
import type { SheetLinks } from "@/types/editor";
import type { TabletopScene, TokenEntity } from "@/types/tabletop";
import { PanelNote } from "@/components/PanelText";
import { PaperNumber } from "@/components/PaperControls";

const MAX_AMOUNT = 999;

const PORTIONS: readonly { value: DamagePortion; label: string }[] = [
  { value: "inteiro", label: "Dano inteiro" },
  { value: "metade", label: "Resistiu: metade" },
  { value: "dobro", label: "Dobro" },
  { value: "nada", label: "Nenhum" },
];

export interface DamageStart {
  amount: number;
  type: string;
  tokenIds: string[];
}

interface TargetChange {
  portion?: DamagePortion;
  resistance?: number;
}

interface DamageDialogProps {
  start: DamageStart;
  scene: TabletopScene;
  edit: EditDocument;
  links: SheetLinks;
  creatures?: ReadonlyMap<string, Creature>;
  onClose: () => void;
}

export function DamageDialog({ start, scene, edit, links, creatures, onClose }: DamageDialogProps) {
  const [values, setValues] = useState<FormValues>({
    kind: "dano",
    amount: String(start.amount),
    type: start.type,
  });
  const [chosen, setChosen] = useState<string[]>(start.tokenIds);
  const [changes, setChanges] = useState<Record<string, TargetChange>>({});
  const [candidates] = useState(() =>
    scene.tokens
      .filter((token) => poolOf(token, links.sheets, "hp"))
      .map((token) => token.id)
      .sort((a, b) => Number(start.tokenIds.includes(b)) - Number(start.tokenIds.includes(a))),
  );
  const ordem = isOrdem(links.system);
  const healing = values.kind === "cura";
  const amount = readCount(values.amount, 0);
  const type = values.type ?? "";
  const set = (key: string, value: string) => {
    setValues((now) => ({ ...now, [key]: value }));
    if (key === "type") {
      setChanges({});
    }
  };
  const bound = { values, onSet: set };
  const change = (id: string, patch: TargetChange) =>
    setChanges((now) => ({ ...now, [id]: { ...now[id], ...patch } }));

  const read = (token: TokenEntity) => {
    const sheet = sheetOf(token, links.sheets);
    const defenses =
      sheet && sheet.kind !== "blocks"
        ? sheetDefenses(sheet.data)
        : creatureDefenses(
            ordem && token.creatureId ? creatures?.get(token.creatureId) : undefined,
          );
    const against = defenseAgainst(defenses, type);
    const portion = changes[token.id]?.portion ?? (against.immune ? "nada" : "inteiro");
    const resistance = changes[token.id]?.resistance ?? against.resistance;
    return {
      token,
      against,
      portion,
      resistance,
      taken: healing ? -amount : damageTaken(amount, portion, resistance),
      hp: poolOf(token, links.sheets, "hp"),
      unit: barsOf(token, links.sheets)[0]?.name ?? "PV",
    };
  };
  const targets = candidates
    .flatMap((id) => scene.tokens.find((token) => token.id === id) ?? [])
    .map(read);
  const hit = targets.filter(({ token }) => chosen.includes(token.id));

  const apply = () => {
    const word = healing ? "Cura" : "Dano";
    const onTable = hit.filter(({ token }) => !token.characterId && (token.bars ?? token.hp));
    const onSheets = new Map(
      hit.flatMap(({ token, taken }) =>
        token.characterId ? [[token.characterId, taken] as const] : [],
      ),
    );
    if (onTable.length > 0) {
      const amounts = new Map(onTable.map(({ token, taken }) => [token.id, taken]));
      edit(
        (document) => applyDamages(document, scene.id, amounts),
        `${word} em ${plural(onTable.length, "token", "tokens")}.`,
      );
    }
    if (onSheets.size > 0) {
      const undos = [...onSheets].map(([id, taken]) => links.vitals.damage([id], taken));
      toastUndo(`${word} em ${plural(onSheets.size, "ficha", "fichas")}.`, () =>
        undos.forEach((undo) => undo()),
      );
    }
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title="Aplicar em quem?" wide>
      <Pick
        {...bound}
        label="O que aplicar"
        field="kind"
        options={[
          { value: "dano", label: "Dano" },
          { value: "cura", label: "Cura" },
        ]}
      />
      <div className="grid grid-cols-2 items-start gap-3 max-sm:grid-cols-1 [--control-height:40px] pointer-coarse:[--control-height:44px] pointer-coarse:[--field-height:44px]">
        <Count {...bound} label="Quantos pontos" field="amount" min={0} max={MAX_AMOUNT} />
        {!healing && ordem && (
          <Drop
            {...bound}
            label="Tipo do dano"
            field="type"
            options={[
              { value: "", label: "Sem tipo" },
              ...RESISTANCE_TYPES.filter((entry) => entry !== "Dano").map((entry) => ({
                value: entry,
                label: entry,
              })),
            ]}
          />
        )}
      </div>
      {targets.length === 0 ? (
        <PanelNote>
          {ordem
            ? "Nenhum token desta cena tem PV anotado."
            : "Nenhum token desta cena tem barra anotada."}
        </PanelNote>
      ) : (
        <ul
          className="m-0 p-0 list-none grid gap-1.5 max-h-[42dvh] overflow-y-auto"
          aria-label="Alvos"
        >
          {targets.map(({ token, against, portion, resistance, taken, hp, unit }) => {
            const picked = chosen.includes(token.id);
            return (
              <li
                key={token.id}
                className="grid gap-2 px-3 py-1 bg-bg border border-line rounded-md has-[[data-target]:checked]:border-brand has-[[data-target]:checked]:bg-brand-soft"
              >
                <label className="flex items-center gap-2.5 min-h-11 cursor-pointer [font:600_var(--text-md)/1.3_var(--font-sans)] [&>input]:size-5 [&>input]:flex-none [&>input]:accent-brand [&>span]:min-w-0 [&>span]:wrap-anywhere [&>small]:ml-auto [&>small]:flex-none [&>small]:[font:500_var(--text-sm)/1.3_var(--font-sans)] [&>small]:text-muted">
                  <input
                    type="checkbox"
                    data-target
                    checked={picked}
                    onChange={() =>
                      setChosen((now) =>
                        picked ? now.filter((id) => id !== token.id) : [...now, token.id],
                      )
                    }
                  />
                  <span>{token.name}</span>
                  <small>{hp && `${hp.current}/${hp.max} ${unit}`}</small>
                </label>
                {picked && !healing && (
                  <div className="flex flex-wrap items-center gap-2 pb-2 [&_select]:w-40 max-md:[&_:is(select,input)]:min-h-11 pointer-coarse:[&_:is(select,input)]:min-h-11 [font:500_var(--text-sm)/1.3_var(--font-sans)] [&>label]:inline-flex [&>label]:items-center [&>label]:gap-1.5 [&>b]:ml-auto [&>b]:[font:400_var(--text-touch)/1_var(--font-stencil)]">
                    <Select
                      compact
                      aria-label={`Quanto ${token.name} sofre`}
                      value={portion}
                      options={PORTIONS}
                      onChange={(event) =>
                        change(token.id, { portion: event.currentTarget.value as DamagePortion })
                      }
                    />
                    <label>
                      Resistência
                      <PaperNumber
                        data-number
                        aria-label={`Resistência de ${token.name}`}
                        value={resistance}
                        min={0}
                        max={MAX_AMOUNT}
                        onCommit={(value) => change(token.id, { resistance: value })}
                      />
                    </label>
                    {against.immune && <span>Imune a {type}</span>}
                    {against.vulnerable && <span>Vulnerável a {type}</span>}
                    <b aria-label={`${token.name} perde ${taken}`}>−{taken}</b>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button tone="primary" disabled={hit.length === 0 || amount === 0} onClick={apply}>
          {healing ? "Curar" : "Aplicar dano"}
          {hit.length > 0 && ` em ${hit.length}`}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
