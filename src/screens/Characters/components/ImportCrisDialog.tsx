import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type CSSProperties, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { createCharacter, updateCharacter } from "@/api/characters";
import { describeError } from "@/api/describeError";
import { ApiError } from "@/api/http";
import { importFromCris } from "@/api/imports";
import { Button } from "@/components/Button";
import { Dialog, DialogActions } from "@/components/Dialog";
import { TextButton } from "@/components/TextButton";
import { TextField } from "@/components/TextField";
import { characterKeys, useOrdemCatalog } from "@/hooks/characters/queries";
import {
  crisToCharacter,
  importPreview,
  type CrisImport,
  type PreviewEntry,
} from "@/utils/characters/crisImport";
import { maxVitals, shownVitals, VITALS, type VitalKey } from "@/utils/characters/sheet";
import { initials, plural } from "@/utils/format";
import { attributes } from "@/utils/ordem/skills";
import type { OrdemCatalog } from "@/types/ordem";
import sheet from "@/styles/components.module.scss";
import styles from "@/styles/characters.module.scss";

const NOTICE =
  "Importação não oficial, sem vínculo com o C.R.I.S., usa somente os dados públicos da ficha.";
const CONSENT =
  "A ficha é minha ou tenho permissão; entendo que é não oficial e pode vir incompleta.";
const FORMAT_CHANGED = "O formato da ficha do C.R.I.S. mudou e a importação ainda não acompanha.";
const LINK_HINT = "No C.R.I.S., desligue 'Ficha privada' e copie o endereço da página.";

const LOOKUP_ERRORS: Record<string, string> = {
  invalid_link: "Cole o link da ficha do C.R.I.S. (crisordemparanormal.com/agente/…).",
  not_found: "Essa ficha não existe no C.R.I.S.",
  private_sheet:
    "Essa ficha é privada. O dono precisa desligar 'Ficha privada' nas configurações dela no C.R.I.S.",
  source_unavailable: "O C.R.I.S. não respondeu. Tente de novo em instantes.",
};

const ORIGIN_LABEL: Record<PreviewEntry["from"], string> = { livro: "Livro", jogador: "Jogador" };

const lookupError = (error: unknown) =>
  error instanceof ApiError ? describeError(error, LOOKUP_ERRORS) : FORMAT_CHANGED;

interface ImportCrisDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaignId: string | null;
}

function ImportNotice() {
  return <p className={styles.charactersImportNotice}>{NOTICE}</p>;
}

function VitalPreview({
  vital,
  current,
  limit,
}: {
  vital: VitalKey;
  current: number;
  limit: number | null;
}) {
  const spec = VITALS.find((entry) => entry.key === vital);
  const fill = limit ? Math.min(1, current / limit) : 0;
  return (
    <div className={`${styles.charactersVital} max-md:gap-2`} data-vital={vital}>
      <span className={styles.charactersVitalLabel}>
        <b>{spec?.label}</b>
        <small>{spec?.name}</small>
        <span className={styles.charactersVitalReading}>
          <span className={styles.charactersVitalValue}>
            {current}
            {limit !== null && <small> / {limit}</small>}
          </span>
        </span>
      </span>
      <span
        className={`${styles.charactersMeter} max-md:before:bg-text`}
        data-unknown={limit === null || undefined}
        style={{ "--fill": fill } as CSSProperties}
      />
    </div>
  );
}

function PreviewColumn({ title, entries }: { title: string; entries: PreviewEntry[] }) {
  return (
    <section className={styles.charactersImportColumn} aria-label={title}>
      <h3>{title}</h3>
      {entries.length === 0 ? (
        <p className={sheet.sheetMuted}>Nada aqui.</p>
      ) : (
        <ul>
          {entries.map((entry) => (
            <li key={`${entry.from}:${entry.name}`}>
              <span>
                {entry.name}
                {entry.count > 1 && ` ×${entry.count}`}
              </span>
              <span className={styles.charactersImportOrigin} data-from={entry.from}>
                {ORIGIN_LABEL[entry.from]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Preview({ result, catalog }: { result: CrisImport; catalog: OrdemCatalog }) {
  const { data } = result;
  const limits = maxVitals(data, catalog);
  const preview = importPreview(result, catalog);
  const lineage = [data.klass?.label, data.trail?.label, data.origin?.label].filter(Boolean);
  return (
    <>
      <div className={styles.charactersImportBand}>
        <span className={styles.charactersImportInitials} aria-hidden="true">
          {initials(result.name)}
        </span>
        <span className={styles.charactersImportWho}>
          <b>{result.name}</b>
          {lineage.length > 0 && <span>{lineage.join(" · ")}</span>}
        </span>
        <span className={styles.charactersImportNex}>
          <small>NEX</small>
          {data.progression.nex}%
        </span>
      </div>
      <div className={styles.charactersImportVitals}>
        {shownVitals(data).map((vital) => (
          <VitalPreview
            key={vital}
            vital={vital}
            current={data.vitals[vital]}
            limit={limits ? limits[vital] : null}
          />
        ))}
      </div>
      <dl className={styles.charactersImportAttributes}>
        {attributes.map((attribute) => (
          <div key={attribute.key}>
            <dt>{attribute.short}</dt>
            <dd>{data.attributes[attribute.key]}</dd>
          </div>
        ))}
      </dl>
      <div className={`${styles.charactersImportColumns} max-sm:grid-cols-1`}>
        <PreviewColumn
          title={preview.hasRituals ? "Poderes, rituais e ataques" : "Poderes e ataques"}
          entries={preview.abilities}
        />
        <PreviewColumn
          title={`Inventário · ${plural(preview.itemCount, "item", "itens")}`}
          entries={preview.items}
        />
      </div>
      {result.skipped.length > 0 && (
        <p className={sheet.sheetMuted}>
          <b>Não reconhecido:</b> {result.skipped.join(", ")}
        </p>
      )}
      <p className={sheet.sheetMuted}>
        <b>Livro</b>: texto do DiceNode. <b>Jogador</b>: vem com o texto do C.R.I.S. A foto não vem.
      </p>
    </>
  );
}

export function ImportCrisDialog({ open, onOpenChange, campaignId }: ImportCrisDialogProps) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const { catalog } = useOrdemCatalog(campaignId, open);
  const [agreed, setAgreed] = useState(false);
  const lookup = useMutation({ mutationFn: importFromCris });
  const result = lookup.data ? crisToCharacter(lookup.data, catalog) : null;

  const create = useMutation({
    mutationFn: async (found: CrisImport) => {
      const record = await createCharacter({
        name: found.name,
        campaignId,
        playerName: found.playerName,
        system: "ordem-paranormal",
        data: found.data,
      });
      return found.notes ? updateCharacter(record.id, { notes: found.notes }) : record;
    },
    onSuccess: async (record) => {
      await Promise.all(
        [characterKeys.list, characterKeys.campaign(campaignId)].map((queryKey) =>
          client.invalidateQueries({ queryKey }),
        ),
      );
      close(false);
      void navigate(`/fichas/${record.id}`);
    },
  });

  function restart() {
    lookup.reset();
    create.reset();
    setAgreed(false);
  }

  function close(next: boolean) {
    if (!next) {
      restart();
    }
    onOpenChange(next);
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const link = new FormData(event.currentTarget).get("link");
    lookup.mutate(String(link ?? ""));
  }

  if (!result) {
    return (
      <Dialog open={open} onOpenChange={close} title="Importar do C.R.I.S.">
        <form className={sheet.sheetDialogForm} onSubmit={search}>
          <TextField
            label="Link da ficha"
            name="link"
            required
            placeholder="crisordemparanormal.com/agente/…"
            hint={LINK_HINT}
          />
          {lookup.isError && (
            <p className={sheet.sheetError} role="alert">
              {lookupError(lookup.error)}
            </p>
          )}
          <DialogActions>
            <Button type="submit" tone="primary" disabled={lookup.isPending}>
              {lookup.isPending ? "Buscando…" : "Buscar ficha"}
            </Button>
          </DialogActions>
          <ImportNotice />
        </form>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={close} title="Assim o agente vai ficar" wide>
      <div className={sheet.sheetDialogForm}>
        <div className={styles.charactersImportTop}>
          <TextButton onClick={restart}>Usar outro link</TextButton>
        </div>
        <Preview result={result} catalog={catalog} />
        <label className={styles.charactersImportConsent}>
          <input
            type="checkbox"
            checked={agreed}
            onChange={(event) => setAgreed(event.target.checked)}
          />
          {CONSENT}
        </label>
        {create.isError && (
          <p className={sheet.sheetError} role="alert">
            {describeError(create.error)}
          </p>
        )}
        <DialogActions>
          <Button tone="secondary" onClick={() => close(false)}>
            Cancelar
          </Button>
          <Button
            tone="primary"
            disabled={!agreed || create.isPending}
            onClick={() => create.mutate(result)}
          >
            {create.isPending ? "Criando…" : "Criar agente"}
          </Button>
        </DialogActions>
        <ImportNotice />
      </div>
    </Dialog>
  );
}
