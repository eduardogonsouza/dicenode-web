import { IconBook2 } from "@tabler/icons-react";
import { useState, type ComponentType, type SetStateAction } from "react";
import { Link } from "react-router";
import { describeError } from "@/api/describeError";
import { BrewBody } from "@/components/BrewReading";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { EntryLine } from "@/components/EntryLine";
import { Notice } from "@/components/Notice";
import { SwitchRow } from "@/components/PaperControls";
import { PanelNote } from "@/components/PanelText";
import { HomebrewMark } from "@/components/Reading";
import { CatalogFold, Prose, Stats } from "@/components/ReadingParts";
import { SearchPick } from "@/components/SearchPick";
import { SmallButton } from "@/components/SmallButton";
import { toastUndo } from "@/components/Toaster";
import { useSheetBook, useSheetSource } from "@/hooks/catalog/useSheetBook";
import { FantasyReading } from "@/screens/Catalog/components/FantasyReading";
import type { Campaign } from "@/types/campaigns";
import type { BlockSheet } from "@/types/blockSheet";
import type { CharacterRecord } from "@/types/character";
import type { BookChange } from "@/types/fantasyBook";
import type { CatalogEntry, OrdemCatalog } from "@/types/ordem";
import { brewOf } from "@/utils/campaigns/homebrew/brews";
import { CAMPAIGN_PARAM } from "@/utils/campaigns/scope";
import { originalName } from "@/utils/catalog/fantasyKinds";
import { addedConditions } from "@/utils/catalog/giveToSheet";
import type { KindSpec } from "@/utils/catalog/kinds";
import { SYSTEM_PARAM } from "@/utils/catalog/source";
import { CATALOGS } from "@/utils/catalog/systems";
import type { VitalsDiff } from "@/utils/characters/vitalsDiff";
import { receiveEntry, undoReceived } from "@/utils/systems/receive";
import type { SystemSlug } from "@/utils/systems/systems";

export interface ReceivingSheet<T extends BlockSheet> {
  record: CharacterRecord;
  data: T;
  setData: (action: SetStateAction<T>) => void;
  changeBars: (diff: VitalsDiff) => void;
}

interface BodyProps {
  entry: CatalogEntry;
  spec: KindSpec | undefined;
  catalog: OrdemCatalog;
}

function OrdemBody({ entry, spec, catalog }: BodyProps) {
  return (
    <>
      <Stats items={CATALOGS["ordem-paranormal"].facts(entry, catalog)} />
      {spec?.texts?.(entry, catalog).map((text, index) => (
        <Prose key={index}>{text}</Prose>
      ))}
    </>
  );
}

const brewBodyOf = (system: SystemSlug) =>
  function SystemBrewBody({ entry }: BodyProps) {
    const brew = brewOf(system, entry.kind);
    return brew && <BrewBody brew={brew} entry={entry} />;
  };

const FantasyBrewBody = brewBodyOf("fantasia-5e");

const BODIES: Record<SystemSlug, ComponentType<BodyProps>> = {
  "ordem-paranormal": OrdemBody,
  "fantasia-5e": (props) =>
    props.entry.campaignId ? (
      <FantasyBrewBody {...props} />
    ) : (
      <FantasyReading entry={props.entry} />
    ),
  "sobrevivencia-zumbi": brewBodyOf("sobrevivencia-zumbi"),
  livre: brewBodyOf("livre"),
};

interface PickOptions<T extends BlockSheet> {
  sheet: ReceivingSheet<T>;
  changesOf?: (before: T, after: T) => readonly BookChange[];
}

interface PickedReadingProps<T extends BlockSheet> extends PickOptions<T>, BodyProps {
  from: SystemSlug;
  onDone: () => void;
}

function PickedReading<T extends BlockSheet>({
  sheet: { record, data, setData, changeBars },
  changesOf,
  from,
  onDone,
  ...reading
}: PickedReadingProps<T>) {
  const { entry } = reading;
  const received = receiveEntry(record.system, data, entry, from);
  const Body = BODIES[from];
  const body = (
    <div className="grid gap-4 w-full min-w-0">
      <Body {...reading} />
    </div>
  );
  const pick = () => {
    if (!received.ok) return;
    const after = received.data as T;
    const conditions = addedConditions(data, after);
    if (conditions.length > 0) {
      changeBars({ addConditions: conditions });
    } else {
      setData(after);
    }
    toastUndo(`${entry.name} na ficha.`, () =>
      conditions.length > 0
        ? changeBars({ removeConditions: conditions })
        : setData((current) => undoReceived(current, data, after)),
    );
    onDone();
  };
  return (
    <>
      {changesOf && received.ok && (
        <dl
          className="grid w-full m-0 [&>div]:grid [&>div]:gap-0.5 [&>div]:py-1.5 [&>div]:border-b [&>div]:border-line [&_dt]:[font:600_var(--text-xs)/1.3_var(--font-sans)] [&_dt]:text-muted [&_dd]:m-0 [&_dd]:[font:500_var(--text-md)/1.4_var(--font-sans)] [&_dd]:wrap-anywhere"
          aria-label="O que muda na ficha"
        >
          {changesOf(data, received.data as T).map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <Button tone="primary" disabled={!received.ok} onClick={pick}>
        Pôr {entry.name} na ficha
      </Button>
      {!received.ok && <PanelNote>{received.reason}.</PanelNote>}
      {changesOf ? (
        <CatalogFold>
          <summary>Ler tudo</summary>
          {body}
        </CatalogFold>
      ) : (
        body
      )}
    </>
  );
}

interface BookScope {
  label: string;
  fits: (entry: CatalogEntry) => boolean;
}

interface BookListProps<T extends BlockSheet> extends PickOptions<T> {
  kinds: readonly string[];
  noun: string;
  scopeOf?: (entries: readonly CatalogEntry[]) => BookScope;
}

function BookList<T extends BlockSheet>({
  kinds,
  noun,
  scopeOf,
  from,
  campaign,
  onDone,
  ...options
}: BookListProps<T> & { from: SystemSlug; campaign: Campaign | undefined; onDone: () => void }) {
  const { campaignId } = options.sheet.record;
  const [everything, setEverything] = useState(false);
  const { entries, catalog, specs, isPending, error, retry } = useSheetBook(
    from,
    kinds,
    campaignId,
  );
  if (isPending) return <Notice tone="status">Abrindo o catálogo…</Notice>;
  if (!entries) {
    return (
      <Notice tone="alert" onRetry={retry}>
        {describeError(error)}
      </Notice>
    );
  }
  const specOf = ({ kind }: CatalogEntry) => specs.find((spec) => spec.kind === kind);
  const scope = scopeOf?.(entries);
  const shown =
    scope && !everything
      ? entries.filter((entry) => entry.campaignId || scope.fits(entry))
      : entries;
  const present = specs.filter(({ kind }) => entries.some((entry) => entry.kind === kind));
  const address = new URLSearchParams(
    campaignId ? { [CAMPAIGN_PARAM]: campaignId } : { [SYSTEM_PARAM]: from },
  );
  return (
    <div className="grid gap-3 min-w-0">
      {error && (
        <Notice tone="alert" onRetry={retry}>
          {describeError(error)}
        </Notice>
      )}
      {scope && (
        <SwitchRow
          label={`Só ${scope.label}`}
          checked={!everything}
          onChange={(only) => setEverything(!only)}
        />
      )}
      <SearchPick
        label={`Buscar ${noun}`}
        items={shown}
        keys={[(entry) => entry.name, originalName]}
        idOf={(entry) => entry.id}
        nameOf={(entry) => entry.name}
        detailOf={(entry) => {
          const line = specOf(entry)?.line?.(entry, catalog);
          return (
            <>
              {line && <EntryLine line={line} className="block" />}
              {entry.campaignId && <HomebrewMark campaignName={campaign?.name} />}
            </>
          );
        }}
        filter={
          present.length > 1
            ? {
                label: "Tipo",
                has: (entry, kind) => entry.kind === kind,
                options: present.map(({ kind, label }) => ({ value: kind, label })),
              }
            : undefined
        }
        empty={entries.length === 0 ? "Ainda não há nada aqui." : undefined}
        reading={(entry) => (
          <PickedReading
            {...options}
            entry={entry}
            spec={specOf(entry)}
            catalog={catalog}
            from={from}
            onDone={onDone}
          />
        )}
        footer={() => (
          <Link
            className="justify-self-start text-text [text-underline-offset:3px] [font:600_var(--text-md)/1.4_var(--font-sans)]"
            to={`/catalogo/${(present[0] ?? specs[0])?.path}?${address.toString()}`}
          >
            Abrir no Catálogo
          </Link>
        )}
      />
    </div>
  );
}

interface SheetBookPickProps<T extends BlockSheet> extends BookListProps<T> {
  small?: boolean;
  keepOpen?: boolean;
}

export function SheetBookPick<T extends BlockSheet>({
  small = false,
  keepOpen = false,
  ...list
}: SheetBookPickProps<T>) {
  const { from, campaign } = useSheetSource(list.sheet.record);
  const [open, setOpen] = useState(false);
  if (!from) return null;
  const Trigger = small ? SmallButton : Button;
  return (
    <>
      <Trigger aria-label={`Escolher ${list.noun} do catálogo`} onClick={() => setOpen(true)}>
        <IconBook2 aria-hidden="true" />
        Do catálogo
      </Trigger>
      <Dialog open={open} onOpenChange={setOpen} title={`Escolher ${list.noun}`}>
        <BookList {...list} from={from} campaign={campaign} onDone={() => setOpen(keepOpen)} />
      </Dialog>
    </>
  );
}
