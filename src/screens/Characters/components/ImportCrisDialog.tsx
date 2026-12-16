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
import { PANEL_ERROR, PANEL_MUTED } from "@/components/panelClasses";
import {
  CHARACTERS_VITAL,
  CHARACTERS_VITAL_LABEL,
  CHARACTERS_VITAL_READING,
  CHARACTERS_VITAL_VALUE,
  VITAL_METER_BASE,
} from "@/components/vitalClasses";

const FORM = "grid grid-cols-1 gap-[13px] wrap-anywhere";
const TOP = "flex justify-end -mt-2 [&>[data-text-button]]:mr-0 [&>[data-text-button]]:pr-0";
const BAND =
  "flex flex-wrap items-center gap-y-3 gap-x-4 py-3.5 px-4 text-text bg-raised border border-line-strong";
const INITIALS =
  "grid place-items-center flex-none size-16 [font:400_var(--text-import-name)/1_var(--font-stencil)] text-text bg-surface border border-line-strong rounded-md";
const WHO =
  "flex-1 min-w-0 grid gap-1.5 [&_b]:[font:800_var(--text-import-name)/1.1_var(--font-sans)] [&_span]:[font:600_var(--text-xs)/1.2_var(--font-sans)]";
const NEX =
  "grid justify-items-end gap-1 [font:400_var(--text-2xl)/1_var(--font-stencil)] [&_small]:[font:600_var(--text-xs)/1.2_var(--font-sans)]";
const VITALS_GRID =
  "grid grid-cols-[repeat(auto-fit,minmax(min(100%,180px),1fr))] gap-y-3 gap-x-4";
const METER = `${VITAL_METER_BASE} h-[34px] cursor-default data-unknown:bg-transparent`;
const ATTRIBUTES =
  "grid grid-cols-5 gap-2 m-0 text-center [&_div]:py-2 [&_div]:bg-bg [&_div]:border [&_div]:border-line [&_dt]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_dt]:text-muted [&_dd]:[margin:4px_0_0] [&_dd]:[font:400_var(--text-xl)/1_var(--font-stencil)]";
const COLUMNS = "grid grid-cols-2 gap-[18px] max-sm:grid-cols-1";
const COLUMN = "min-w-0";
const HEADING = "m-0 mb-1 [font:600_var(--text-md)/1.3_var(--font-sans)] text-muted";
const LIST = "m-0 p-0 list-none";
const ENTRY =
  "flex items-center justify-between gap-2.5 py-[7px] pr-0.5 [font:600_var(--text-import-entry)/1.3_var(--font-sans)] border-b border-line";
const ORIGIN =
  "flex-none py-1 px-1.5 [font:600_var(--text-xs)/1_var(--font-sans)] text-muted border border-line rounded-md data-[from=jogador]:text-text data-[from=jogador]:bg-raised data-[from=jogador]:border-line-strong";
const IMPORT_NOTICE =
  "m-0 pt-2.5 [font:400_var(--text-version)/1.5_var(--font-sans)] text-muted border-t border-dashed border-line";
const CONSENT_ROW =
  "flex items-start gap-2.5 [font:400_var(--text-md)/1.4_var(--font-sans)]";
const CHECKBOX = "flex-none size-[18px] m-0 mt-0.5 accent-text";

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
  return <p className={IMPORT_NOTICE}>{NOTICE}</p>;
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
    <div className={CHARACTERS_VITAL} data-vital={vital}>
      <span className={CHARACTERS_VITAL_LABEL}>
        <b>{spec?.label}</b>
        <small>{spec?.name}</small>
        <span className={CHARACTERS_VITAL_READING}>
          <span className={CHARACTERS_VITAL_VALUE}>
            {current}
            {limit !== null && <small> / {limit}</small>}
          </span>
        </span>
      </span>
      <span
        className={METER}
        data-unknown={limit === null || undefined}
        style={{ "--fill": fill } as CSSProperties}
      />
    </div>
  );
}

function PreviewColumn({ title, entries }: { title: string; entries: PreviewEntry[] }) {
  return (
    <section className={COLUMN} aria-label={title}>
      <h3 className={HEADING}>{title}</h3>
      {entries.length === 0 ? (
        <p className={PANEL_MUTED}>Nada aqui.</p>
      ) : (
        <ul className={LIST}>
          {entries.map((entry) => (
            <li className={ENTRY} key={`${entry.from}:${entry.name}`}>
              <span>
                {entry.name}
                {entry.count > 1 && ` ×${entry.count}`}
              </span>
              <span className={ORIGIN} data-from={entry.from}>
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
      <div className={BAND}>
        <span className={INITIALS} aria-hidden="true">
          {initials(result.name)}
        </span>
        <span className={WHO}>
          <b>{result.name}</b>
          {lineage.length > 0 && <span>{lineage.join(" · ")}</span>}
        </span>
        <span className={NEX}>
          <small>NEX</small>
          {data.progression.nex}%
        </span>
      </div>
      <div className={VITALS_GRID}>
        {shownVitals(data).map((vital) => (
          <VitalPreview
            key={vital}
            vital={vital}
            current={data.vitals[vital]}
            limit={limits ? limits[vital] : null}
          />
        ))}
      </div>
      <dl className={ATTRIBUTES}>
        {attributes.map((attribute) => (
          <div key={attribute.key}>
            <dt>{attribute.short}</dt>
            <dd>{data.attributes[attribute.key]}</dd>
          </div>
        ))}
      </dl>
      <div className={COLUMNS}>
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
        <p className={PANEL_MUTED}>
          <b>Não reconhecido:</b> {result.skipped.join(", ")}
        </p>
      )}
      <p className={PANEL_MUTED}>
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
        <form className={FORM} onSubmit={search}>
          <TextField
            label="Link da ficha"
            name="link"
            required
            placeholder="crisordemparanormal.com/agente/…"
            hint={LINK_HINT}
          />
          {lookup.isError && (
            <p className={PANEL_ERROR} role="alert">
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
      <div className={FORM}>
        <div className={TOP}>
          <TextButton onClick={restart}>Usar outro link</TextButton>
        </div>
        <Preview result={result} catalog={catalog} />
        <label className={CONSENT_ROW}>
          <input
            className={CHECKBOX}
            type="checkbox"
            checked={agreed}
            onChange={(event) => setAgreed(event.target.checked)}
          />
          {CONSENT}
        </label>
        {create.isError && (
          <p className={PANEL_ERROR} role="alert">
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
