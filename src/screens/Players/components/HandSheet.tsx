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
import { useSheetRoll } from "@/hooks/characters/rolls";
import { damageRoll, sheetAttackTest } from "@/utils/characters/sheet";
import { RollButton } from "@/components/SheetAttacks";
import { RollReadout } from "@/screens/Archive/components/RollReadout";
import type { OrdemCatalog } from "@/types/ordem";
import styles from "@/styles/live.module.scss";
import { textButtonClass } from "@/components/TextButton";
import sheet from "@/styles/components.module.scss";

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
    <section className={styles.handSheetSheet} aria-label="Sua ficha">
      <h3 className={styles.handSheetTitle}>Sua ficha</h3>
      {!characters ? (
        <p className={sheet.sheetMuted}>Procurando a sua ficha…</p>
      ) : !id ? (
        <p className={sheet.sheetMuted}>Você ainda não tem ficha nesta campanha.</p>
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
    return <p className={sheet.sheetMuted}>Abrindo a ficha…</p>;
  }
  if (character.isError) {
    return <p className={sheet.sheetMuted}>{describeError(character.error)}</p>;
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
      <p className={styles.handSheetAgent}>
        {switcher || <b>{header.name}</b>}
        <span data-state={state}>{SAVE_LABELS[state]}</span>
      </p>
      {state === "conflict" && (
        <button type="button" className={textButtonClass()} onClick={onReload}>
          Abrir a versão mais nova
        </button>
      )}
      <fieldset className={styles.handSheetVitals} disabled={locked}>
        <legend className={styles.handSheetFacts}>
          Defesa <b>{defense(data)}</b> · NEX <b>{data.progression.nex}%</b>
        </legend>
        <VitalMeters
          data={data}
          max={sheet.max}
          onChange={sheet.setData}
          onVitals={sheet.changeVitals}
        />
      </fieldset>
      {state !== "readonly" && <QuickAttacks data={data} characterId={record.id} />}
      <button type="button" className={styles.handSheetOpen} onClick={() => setFull(true)}>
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
  return (
    data.attacks.length > 0 && (
      <section className={styles.handSheetAttacks} aria-label="Ataques">
        <h4 className={styles.handSheetFacts}>Ataques</h4>
        <ul>
          {data.attacks.map((attack) => (
            <li key={attack.id}>
              <b>{attack.name}</b>
              <RollButton
                caption="Teste"
                subject={attack.name}
                request={sheetAttackTest(data, attack)}
                busy={rolling.pending}
                onRoll={rolling.toss}
              />
              <RollButton
                caption="Dano"
                subject={attack.name}
                request={damageRoll(attack, data.attributes)}
                busy={rolling.pending}
                onRoll={rolling.toss}
              />
            </li>
          ))}
        </ul>
        {rolling.roll && (
          <div aria-hidden="true">
            <RollReadout roll={rolling.roll} className={styles.handSheetRoll} />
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
    <p className={rolling.failed ? sheet.sheetError : sheet.sheetMuted} aria-live="polite">
      {roll && !pending && (
        <span className="visually-hidden">{`${roll.label ?? "Rolagem"}: ${roll.total}. `}</span>
      )}
      {pending && "Rolando…"}
      {rolling.delivered && "No histórico do mestre."}
      {rolling.failed && (
        <>
          O mestre não recebeu esta rolagem.{" "}
          <button type="button" className={textButtonClass()} onClick={rolling.retry}>
            Rolar de novo
          </button>
        </>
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
      className={styles.handSheetFull}
      aria-label={`Ficha de ${sheet.header.name}`}
      onClose={onClose}
    >
      <button
        type="button"
        className={styles.handSheetClose}
        aria-label="Fechar a ficha e voltar à mesa"
        onClick={onClose}
      >
        <IconX aria-hidden="true" />
      </button>
      <CharacterSheet sheet={sheet} onReload={onReload} />
    </dialog>
  );
}
