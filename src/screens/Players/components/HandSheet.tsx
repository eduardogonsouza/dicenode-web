import { IconX } from "@tabler/icons-react";
import { useCallback, useState, type ReactNode } from "react";
import { Select } from "@/components/FormControls";
import { CharacterSheet, SAVE_LABELS } from "@/components/CharacterSheet";
import { VitalMeters } from "./SheetVitals";
import { defense } from "@/utils/characters/defenses";
import {
  useCharacterSheet,
  useSheetSource,
  type CharacterSheetSession,
} from "@/hooks/characters/useCharacterSheet";
import { describeError } from "@/api/describeError";
import type { CharacterData, CharacterRecord } from "@/types/character";
import { MomentBonus } from "@/components/MomentBonus";
import { useMomentBonus, useSheetRoll } from "@/hooks/characters/rolls";
import { damageRoll, sheetAttackTest } from "@/utils/characters/sheet";
import { RollButton } from "@/components/SheetAttacks";
import { RollReadout } from "@/screens/Archive/components/RollReadout";
import type { OrdemCatalog } from "@/types/ordem";
import { textButtonClass } from "@/components/TextButton";
import { PANEL_ERROR, PANEL_MUTED } from "@/components/panelClasses";

const HAND_SHEET_SHEET = "grid gap-2 mt-3.5";
const HAND_SHEET_TITLE = "m-0 [font:600_var(--text-xs)/24px_var(--font-sans)] border-b border-line";
const HAND_SHEET_AGENT =
  "flex flex-wrap items-baseline justify-between gap-y-1 gap-x-2.5 m-0 [&_b]:[font:800_var(--text-display-sm)/1.3_var(--font-sans)] [&_select]:flex-1 [&_select]:min-w-0 [&_span]:[font:400_var(--text-xs)/1.2_var(--font-sans)] [&_span]:text-muted [&_span:not([data-state=saved],[data-state=saving])]:font-bold [&_span:not([data-state=saved],[data-state=saving])]:text-text";
const HAND_SHEET_VITALS = "grid gap-2.5 min-w-0 m-0 p-0 border-none disabled:opacity-70";
const HAND_SHEET_FACTS =
  "p-0 [font:400_var(--text-sm)/1.4_var(--font-sans)] [&_b]:[font:400_var(--text-control)/1_var(--font-stencil)]";
const HAND_SHEET_OPEN =
  "min-h-[38px] [font:600_var(--text-xs)/1_var(--font-sans)] text-on-brand bg-brand border-none cursor-pointer focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2";
const HAND_SHEET_ATTACKS =
  "grid gap-1.5 [&_h4]:m-0 [&_ul]:grid [&_ul]:gap-1.5 [&_ul]:m-0 [&_ul]:p-0 [&_ul]:list-none [&_li]:grid [&_li]:grid-cols-2 [&_li]:gap-y-1 [&_li]:gap-x-1.5 [&_li>b]:col-span-full [&_li>b]:wrap-break-word [&_li>b]:[font:700_var(--text-md)/1.25_var(--font-sans)] [&_p]:m-0";
const HAND_SHEET_ROLL = "py-2.5 px-3";
const ROLL_DELIVERY = `${PANEL_MUTED} data-failed:max-w-none`;
const HAND_SHEET_FULL =
  "size-full max-w-none max-h-none m-0 pt-16 px-[max(16px,calc((100vw-1392px)/2))] pb-6 overflow-y-auto text-text bg-bg border-none backdrop:bg-bg";
const HAND_SHEET_CLOSE =
  "fixed top-3 right-4 z-3 grid place-items-center size-10 text-on-brand bg-brand border-none rounded-md shadow-md cursor-pointer [&_svg]:size-5 focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2";

interface HandSheetProps {
  characters: CharacterRecord[] | undefined;
  linkedId: string | null;
  chosenId: string | null;
  onChoose: (id: string) => void;
}

export function HandSheet({ characters, linkedId, chosenId, onChoose }: HandSheetProps) {
  const known = (id: string | null) => characters?.some((character) => character.id === id);
  const id = [chosenId, linkedId].find(known) ?? characters?.[0]?.id;

  return (
    <section className={HAND_SHEET_SHEET} aria-label="Sua ficha">
      <h3 className={HAND_SHEET_TITLE}>Sua ficha</h3>
      {!characters ? (
        <p className={PANEL_MUTED}>Procurando a sua ficha…</p>
      ) : !id ? (
        <p className={PANEL_MUTED}>Você ainda não tem ficha nesta campanha.</p>
      ) : (
        <LoadedSheet
          key={id}
          characterId={id}
          switcher={
            characters.length > 1 && (
              <Select
                compact
                aria-label="Trocar de ficha"
                value={id}
                options={characters.map((character) => ({
                  value: character.id,
                  label: character.name,
                }))}
                onChange={(event) => onChoose(event.currentTarget.value)}
              />
            )
          }
        />
      )}
    </section>
  );
}

interface LoadedSheetProps {
  characterId: string;
  switcher: ReactNode;
}

export function LoadedSheet({ characterId, switcher }: LoadedSheetProps) {
  const { character, catalog, catalogPending, key, reload } = useSheetSource(characterId);
  if (character.isPending || catalogPending) {
    return <p className={PANEL_MUTED}>Abrindo a ficha…</p>;
  }
  if (character.isError) {
    return <p className={PANEL_MUTED}>{describeError(character.error)}</p>;
  }
  return (
    <QuickSheet
      key={key}
      record={character.data}
      catalog={catalog}
      switcher={switcher}
      onReload={reload}
    />
  );
}

interface QuickSheetProps {
  record: CharacterRecord;
  catalog: OrdemCatalog;
  switcher: ReactNode;
  onReload: () => void;
}

function QuickSheet({ record, catalog, switcher, onReload }: QuickSheetProps) {
  const sheet = useCharacterSheet(record, catalog);
  const [full, setFull] = useState(false);
  const { data, header, state, locked } = sheet;

  return (
    <>
      <p className={HAND_SHEET_AGENT}>
        {switcher || <b>{header.name}</b>}
        <span data-state={state}>{SAVE_LABELS[state]}</span>
      </p>
      {state === "conflict" && (
        <button type="button" className={textButtonClass()} onClick={onReload}>
          Abrir a versão mais nova
        </button>
      )}
      <fieldset className={HAND_SHEET_VITALS} disabled={locked}>
        <legend className={HAND_SHEET_FACTS}>
          Defesa <b>{defense(data)}</b> · NEX <b>{data.progression.nex}%</b>
        </legend>
        <VitalMeters
          data={data}
          catalog={catalog}
          max={sheet.max}
          onChange={sheet.setData}
          onVitals={sheet.changeVitals}
        />
      </fieldset>
      {state !== "readonly" && <QuickAttacks data={data} characterId={record.id} />}
      <button type="button" className={HAND_SHEET_OPEN} onClick={() => setFull(true)}>
        Ficha completa
      </button>
      {full && <FullSheet sheet={sheet} onReload={onReload} onClose={() => setFull(false)} />}
    </>
  );
}

interface QuickAttacksProps {
  data: CharacterData;
  characterId: string;
}

function QuickAttacks({ data, characterId }: QuickAttacksProps) {
  const rolling = useSheetRoll(characterId, true);
  const { bonus, setBonus, toss } = useMomentBonus(rolling);
  return (
    data.attacks.length > 0 && (
      <section data-hand-attacks className={HAND_SHEET_ATTACKS} aria-label="Ataques">
        <h4 className={HAND_SHEET_FACTS}>Ataques</h4>
        <MomentBonus value={bonus} onChange={setBonus} />
        <ul>
          {data.attacks.map((attack) => (
            <li key={attack.id}>
              <b>{attack.name}</b>
              <RollButton
                caption="Teste"
                subject={attack.name}
                request={sheetAttackTest(data, attack)}
                busy={rolling.pending}
                onRoll={toss}
              />
              <RollButton
                caption="Dano"
                subject={attack.name}
                request={damageRoll(attack, data.attributes)}
                busy={rolling.pending}
                onRoll={toss}
              />
            </li>
          ))}
        </ul>
        {rolling.roll && (
          <div aria-hidden="true">
            <RollReadout roll={rolling.roll} className={HAND_SHEET_ROLL} />
          </div>
        )}
        <RollDelivery rolling={rolling} />
      </section>
    )
  );
}

function RollDelivery({ rolling }: { rolling: ReturnType<typeof useSheetRoll> }) {
  const { roll, pending } = rolling;
  return (
    <p className={ROLL_DELIVERY} data-failed={rolling.failed || undefined} aria-live="polite">
      {roll && !pending && (
        <span className="sr-only">{`${roll.label ?? "Rolagem"}: ${roll.total}. `}</span>
      )}
      {pending && "Rolando…"}
      {rolling.delivered && "O mestre recebeu a rolagem."}
      {rolling.failed && (
        <span className={PANEL_ERROR}>
          O mestre não recebeu esta rolagem.{" "}
          <button type="button" className={textButtonClass()} onClick={rolling.retry}>
            Rolar de novo
          </button>
        </span>
      )}
    </p>
  );
}

interface FullSheetProps {
  sheet: CharacterSheetSession;
  onReload: () => void;
  onClose: () => void;
}

function FullSheet({ sheet, onReload, onClose }: FullSheetProps) {
  const open = useCallback((dialog: HTMLDialogElement | null) => {
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  return (
    <dialog
      ref={open}
      className={HAND_SHEET_FULL}
      aria-label={`Ficha de ${sheet.header.name}`}
      onClose={onClose}
    >
      <button
        type="button"
        className={HAND_SHEET_CLOSE}
        aria-label="Fechar a ficha e voltar à mesa"
        onClick={onClose}
      >
        <IconX aria-hidden="true" />
      </button>
      <CharacterSheet sheet={sheet} onReload={onReload} />
    </dialog>
  );
}
