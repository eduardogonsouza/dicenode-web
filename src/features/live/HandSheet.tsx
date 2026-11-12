import { IconX } from "@tabler/icons-react";
import { useCallback, useState, type ReactNode } from "react";
import { inputClass } from "@/components/PaperControls";
import { CharacterSheet, SAVE_LABELS } from "@/features/characters/CharacterSheet";
import { VitalMeters } from "@/features/characters/SheetVitals";
import { defense } from "@/features/characters/defenses";
import {
  useCharacterSheet,
  useSheetSource,
  type CharacterSheetSession,
} from "@/features/characters/useCharacterSheet";
import { describeError } from "@/lib/api/describeError";
import type { CharacterRecord } from "@/types/characters";
import type { OrdemCatalog } from "@/types/ordem";
import styles from "./live.module.scss";
import { textButtonClass } from "@/components/TextButton";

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
        <p className={styles.handSheetHint}>Procurando a sua ficha…</p>
      ) : !id ? (
        <p className={styles.handSheetHint}>Você ainda não tem ficha nesta campanha.</p>
      ) : (
        <LoadedSheet
          key={id}
          characterId={id}
          switcher={
            characters.length > 1 && (
              <select
                aria-label="Trocar de ficha"
                className={inputClass}
                value={id}
                onChange={(event) => onChoose(event.currentTarget.value)}
              >
                {characters.map((character) => (
                  <option key={character.id} value={character.id}>
                    {character.name}
                  </option>
                ))}
              </select>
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

function LoadedSheet({ characterId, switcher }: LoadedSheetProps) {
  const { character, catalog, catalogPending, key, reload } = useSheetSource(characterId);
  if (character.isPending || catalogPending) {
    return <p className={styles.handSheetHint}>Abrindo a ficha…</p>;
  }
  if (character.isError) {
    return <p className={styles.handSheetHint}>{describeError(character.error)}</p>;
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
        <VitalMeters data={data} max={sheet.max} onChange={sheet.setData} />
      </fieldset>
      <button type="button" className={styles.handSheetOpen} onClick={() => setFull(true)}>
        Ficha completa
      </button>
      {full && <FullSheet sheet={sheet} onReload={onReload} onClose={() => setFull(false)} />}
    </>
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
