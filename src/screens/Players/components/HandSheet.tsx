import { Dialog } from "@base-ui/react/dialog";
import { IconX } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { Select } from "@/components/FormControls";
import { BarMeters, RollPills } from "@/components/BlockPieces";
import { BlockSheet } from "@/components/BlockSheet";
import { CharacterSheet } from "@/components/CharacterSheet";
import { SAVE_LABELS } from "@/components/SheetFrame";
import { SheetSearchNote, StaleSheetNote, type SheetSearch } from "./SheetSearch";
import { VitalMeters } from "./SheetVitals";
import { defense } from "@/utils/characters/defenses";
import {
  useCharacterSheet,
  useSheetSource,
  type SheetSession,
} from "@/hooks/characters/useCharacterSheet";
import { RollOutcome, SurvivalSkills } from "@/components/SurvivalPieces";
import { SurvivalSheet } from "@/components/SurvivalSheet";
import { useSurvivalRoll } from "@/hooks/characters/useSurvivalRoll";
import { totalText } from "@/utils/dice/dice";
import { labelOf } from "@/utils/systems/survival/rules";
import { AttackRolls } from "@/components/FantasyCards";
import { StancePick, TrainedSkills } from "@/components/FantasyPieces";
import { FantasySheet } from "@/components/FantasySheet";
import { useFantasyPlay } from "@/hooks/characters/useFantasyPlay";
import { useBlockSheet, useFantasySheet, useSurvivalSheet } from "@/hooks/characters/useBlockSheet";
import { FANTASY_SYSTEM, isOrdem, SURVIVAL_SYSTEM } from "@/utils/systems/systems";
import { describeError } from "@/api/describeError";
import type { CharacterData, CharacterRecord } from "@/types/character";
import { MomentBonus } from "@/components/MomentBonus";
import { useMomentBonus, useSheetRoll } from "@/hooks/characters/rolls";
import { damageRoll, sheetAttackTest } from "@/utils/characters/sheet";
import { effortUnit, turnLimit } from "@/utils/characters/spending";
import { withoutSpentBoosts } from "@/utils/characters/weaponBoost";
import { RollButton } from "@/components/SheetAttacks";
import { RollReadout } from "@/screens/Archive/components/RollReadout";
import type { OrdemCatalog } from "@/types/ordem";
import { textButtonClass } from "@/components/TextButton";
import { PanelNote, PanelError } from "@/components/PanelText";

interface HandSheetProps {
  search: SheetSearch;
  characters: CharacterRecord[];
  characterId: string | undefined;
  onChoose: (id: string) => void;
}

export function HandSheet({ search, characters, characterId, onChoose }: HandSheetProps) {
  return (
    <section className="grid gap-2" aria-label="Minha ficha">
      {!characterId ? (
        <SheetSearchNote search={search} />
      ) : (
        <LoadedSheet
          key={characterId}
          characterId={characterId}
          switcher={
            characters.length > 1 && (
              <Select
                compact
                aria-label="Trocar de ficha"
                value={characterId}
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
  const { character, catalog, rulesPending, key, reload } = useSheetSource(characterId);
  if (!character.data && character.isError) {
    return <PanelNote>{describeError(character.error)}</PanelNote>;
  }
  if (!character.data || rulesPending) {
    return <PanelNote>Abrindo a ficha…</PanelNote>;
  }
  return (
    <>
      {character.isError && <StaleSheetNote />}
      {isOrdem(character.data.system) ? (
        <QuickSheet
          key={key}
          record={character.data}
          catalog={catalog}
          switcher={switcher}
          onReload={reload}
        />
      ) : character.data.system === SURVIVAL_SYSTEM ? (
        <QuickSurvivalSheet
          key={key}
          record={character.data}
          switcher={switcher}
          onReload={reload}
        />
      ) : character.data.system === FANTASY_SYSTEM ? (
        <QuickFantasySheet
          key={key}
          record={character.data}
          switcher={switcher}
          onReload={reload}
        />
      ) : (
        <QuickBlockSheet key={key} record={character.data} switcher={switcher} onReload={reload} />
      )}
    </>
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
      <QuickHead sheet={sheet} switcher={switcher} onReload={onReload} />
      <fieldset
        className="grid gap-2.5 min-w-0 m-0 p-0 border-none disabled:opacity-70"
        disabled={locked}
      >
        <legend className="mb-2.5 p-0 [font:400_var(--text-sm)/1.4_var(--font-sans)] [&_b]:[font:400_var(--text-control)/1_var(--font-stencil)]">
          Defesa <b>{defense(data)}</b> · NEX <b>{data.progression.nex}%</b> · Limite{" "}
          <b>{turnLimit(data, catalog).total}</b> {effortUnit(data)} por turno
        </legend>
        <VitalMeters
          data={data}
          catalog={catalog}
          max={sheet.max}
          onChange={sheet.setData}
          onVitals={sheet.changeVitals}
        />
      </fieldset>
      {state !== "readonly" && (
        <QuickAttacks data={data} characterId={record.id} onChange={sheet.setData} />
      )}
      <Button tone="primary" onClick={() => setFull(true)}>
        Ficha completa
      </Button>
      {full && (
        <FullSheet name={header.name} onClose={() => setFull(false)}>
          <CharacterSheet sheet={sheet} onReload={onReload} />
        </FullSheet>
      )}
    </>
  );
}

function QuickHead({
  sheet: { header, state },
  switcher,
  onReload,
}: {
  sheet: SheetSession;
  switcher: ReactNode;
  onReload: () => void;
}) {
  return (
    <>
      <p className="flex flex-wrap items-baseline justify-between gap-y-1 gap-x-2.5 m-0 [&_b]:[font:800_var(--text-display-sm)/1.3_var(--font-sans)] [&_select]:flex-1 [&_select]:min-w-0 [&_span]:[font:400_var(--text-xs)/1.2_var(--font-sans)] [&_span]:text-muted [&_span:not([data-state=saved],[data-state=saving])]:font-bold [&_span:not([data-state=saved],[data-state=saving])]:text-text">
        {switcher || <b>{header.name}</b>}
        <span data-state={state}>{SAVE_LABELS[state]}</span>
      </p>
      {state === "conflict" && (
        <button type="button" className={textButtonClass()} onClick={onReload}>
          Abrir a versão mais nova
        </button>
      )}
    </>
  );
}

function QuickBlockSheet({ record, switcher, onReload }: Omit<QuickSheetProps, "catalog">) {
  const sheet = useBlockSheet(record);
  const rolling = useSheetRoll(record.id, true);
  const [full, setFull] = useState(false);
  const { data, header, state, locked, changeBars } = sheet;
  return (
    <>
      <QuickHead sheet={sheet} switcher={switcher} onReload={onReload} />
      <fieldset
        className="grid gap-4 min-w-0 m-0 p-0 border-none disabled:opacity-70"
        disabled={locked}
      >
        <legend className="sr-only">Barras</legend>
        {data.bars.length === 0 && (
          <PanelNote>Esta ficha ainda não tem barras. Crie na ficha completa.</PanelNote>
        )}
        <BarMeters data={data} onBars={changeBars} />
      </fieldset>
      {state !== "readonly" && data.rolls.length > 0 && (
        <section className="grid gap-1.5" aria-label="Rolagens da ficha">
          <h4 className="m-0 p-0 [font:400_var(--text-sm)/1.4_var(--font-sans)]">Rolagens</h4>
          <RollPills rolls={data.rolls} disabled={rolling.pending} onRoll={rolling.toss} />
          {rolling.roll && (
            <div aria-hidden="true">
              <RollReadout roll={rolling.roll} className="py-2.5 px-3" />
            </div>
          )}
          <RollDelivery rolling={rolling} />
        </section>
      )}
      <Button tone="primary" onClick={() => setFull(true)}>
        Ficha completa
      </Button>
      {full && (
        <FullSheet name={header.name} onClose={() => setFull(false)}>
          <BlockSheet sheet={sheet} onReload={onReload} />
        </FullSheet>
      )}
    </>
  );
}

function QuickSurvivalSheet({ record, switcher, onReload }: Omit<QuickSheetProps, "catalog">) {
  const sheet = useSurvivalSheet(record);
  const rolling = useSheetRoll(record.id, true);
  const rolls = useSurvivalRoll(sheet, rolling);
  const [full, setFull] = useState(false);
  const { data, header, state, locked, changeBars } = sheet;
  return (
    <>
      <QuickHead sheet={sheet} switcher={switcher} onReload={onReload} />
      <fieldset
        className="grid gap-4 min-w-0 m-0 p-0 border-none disabled:opacity-70"
        disabled={locked}
      >
        <legend className="sr-only">Status</legend>
        <BarMeters data={data} onBars={changeBars} />
      </fieldset>
      {state !== "readonly" && (
        <section className="grid gap-2" aria-label="Perícias">
          {rolling.roll && (
            <div className="grid gap-2 p-3 bg-raised rounded-md">
              <RollReadout roll={rolling.roll} riskName={labelOf(data, "tensao")} />
              <RollOutcome data={data} rolls={rolls} />
            </div>
          )}
          <RollDelivery rolling={rolling} />
          <SurvivalSkills data={data} rolls={rolls} />
        </section>
      )}
      <Button tone="primary" onClick={() => setFull(true)}>
        Ficha completa
      </Button>
      {full && (
        <FullSheet name={header.name} onClose={() => setFull(false)}>
          <SurvivalSheet sheet={sheet} onReload={onReload} />
        </FullSheet>
      )}
    </>
  );
}

function QuickFantasySheet({ record, switcher, onReload }: Omit<QuickSheetProps, "catalog">) {
  const sheet = useFantasySheet(record);
  const rolling = useSheetRoll(record.id, true);
  const play = useFantasyPlay(sheet, rolling);
  const [full, setFull] = useState(false);
  const { data, header, state, locked } = sheet;
  return (
    <>
      <QuickHead sheet={sheet} switcher={switcher} onReload={onReload} />
      <fieldset
        className="grid gap-4 min-w-0 m-0 p-0 border-none disabled:opacity-70"
        disabled={locked}
      >
        <legend className="sr-only">Status</legend>
        <BarMeters data={data} onBars={play.changeLife} />
      </fieldset>
      {state !== "readonly" && (
        <section className="grid gap-2" aria-label="Rolagens">
          {rolling.roll && (
            <div className="grid gap-2 p-3 bg-raised rounded-md">
              <RollReadout roll={rolling.roll} />
            </div>
          )}
          <RollDelivery rolling={rolling} />
          <StancePick play={play} />
          <AttackRolls data={data} play={play} />
          <TrainedSkills data={data} play={play} />
        </section>
      )}
      <Button tone="primary" onClick={() => setFull(true)}>
        Ficha completa
      </Button>
      {full && (
        <FullSheet name={header.name} onClose={() => setFull(false)}>
          <FantasySheet sheet={sheet} onReload={onReload} />
        </FullSheet>
      )}
    </>
  );
}

interface QuickAttacksProps {
  data: CharacterData;
  characterId: string;
  onChange: (data: CharacterData) => void;
}

function QuickAttacks({ data, characterId, onChange }: QuickAttacksProps) {
  const rolling = useSheetRoll(characterId, true);
  const { bonus, setBonus, toss } = useMomentBonus(rolling);
  return (
    data.attacks.length > 0 && (
      <section
        data-hand-attacks
        className="grid gap-1.5 [&_h4]:m-0 [&_ul]:grid [&_ul]:gap-1.5 [&_ul]:m-0 [&_ul]:p-0 [&_ul]:list-none [&_li]:grid [&_li]:grid-cols-2 [&_li]:gap-y-1 [&_li]:gap-x-1.5 [&_li>b]:col-span-full [&_li>b]:wrap-break-word [&_li>b]:[font:700_var(--text-md)/1.25_var(--font-sans)] [&_p]:m-0"
        aria-label="Ataques"
      >
        <h4 className="p-0 [font:400_var(--text-sm)/1.4_var(--font-sans)] [&_b]:[font:400_var(--text-control)/1_var(--font-stencil)]">
          Ataques
        </h4>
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
                onRoll={(request) => {
                  toss(request);
                  onChange(withoutSpentBoosts(data, attack));
                }}
              />
            </li>
          ))}
        </ul>
        {rolling.roll && (
          <div aria-hidden="true">
            <RollReadout roll={rolling.roll} className="py-2.5 px-3" />
          </div>
        )}
        <RollDelivery rolling={rolling} />
      </section>
    )
  );
}

export function RollDelivery({ rolling }: { rolling: ReturnType<typeof useSheetRoll> }) {
  const { roll, pending } = rolling;
  return (
    <p
      className="m-0 max-w-[64ch] [font:500_var(--text-lg)/1.5_var(--font-sans)] text-muted data-failed:max-w-none"
      data-failed={rolling.failed || undefined}
      aria-live="polite"
    >
      {roll && !pending && (
        <span className="sr-only">{`${roll.label ?? "Rolagem"}: ${totalText(roll)}. `}</span>
      )}
      {pending && "Rolando…"}
      {rolling.delivered && "O mestre recebeu a rolagem."}
      {rolling.failed && (
        <PanelError as="span">
          O mestre não recebeu esta rolagem.{" "}
          <button type="button" className={textButtonClass()} onClick={rolling.retry}>
            Rolar de novo
          </button>
        </PanelError>
      )}
    </p>
  );
}

interface FullSheetProps {
  name: string;
  children: ReactNode;
  onClose: () => void;
}

function FullSheet({ name, children, onClose }: FullSheetProps) {
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Popup
          className="fixed inset-0 z-20 pt-16 px-[max(16px,calc((100vw-1392px)/2))] pb-6 overflow-y-auto text-text bg-bg [outline:none]"
          aria-label={`Ficha de ${name}`}
        >
          <Dialog.Close
            className="fixed top-3 right-4 z-3 grid place-items-center size-10 pointer-coarse:size-11 text-on-brand bg-brand border-none rounded-md shadow-md cursor-pointer focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
            aria-label="Fechar a ficha e voltar à mesa"
          >
            <IconX className="size-5" aria-hidden="true" />
          </Dialog.Close>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
