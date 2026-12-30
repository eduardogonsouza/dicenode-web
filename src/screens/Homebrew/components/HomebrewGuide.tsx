import { IconArrowLeft, IconCheck, IconDownload, IconTrash } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { describeError } from "@/api/describeError";
import { PanelError } from "@/components/PanelText";
import { useLeaveWarning, useMediaQuery } from "@/hooks/browser";
import { useHomebrewActions } from "@/hooks/campaigns/homebrew/queries";
import { useJsonDownload } from "@/hooks/transfer/useJsonDownload";
import { useDebouncedSave } from "@/hooks/useDebouncedSave";
import type { CreatedValues } from "@/types/character";
import type { CatalogEntry, HomebrewKind, OrdemCatalog } from "@/types/ordem";
import { homebrewData, homebrewValues } from "@/utils/campaigns/homebrew/homebrew";
import { newEntryName, startingValues } from "@/utils/campaigns/homebrew/homebrewDefaults";
import {
  answerOf,
  GUIDES,
  NAME_QUESTION,
  optionOf,
  partsOf,
  type PartContext,
} from "@/utils/campaigns/homebrew/questions";
import { homebrewSpec } from "@/utils/catalog/source";
import { writeHomebrew } from "@/utils/transfer/homebrew";
import { plainText } from "@/utils/richDoc";
import { EDITING, NOT_SAVED, SAVED_ON_ACCOUNT, SAVING } from "@/utils/saveLabels";
import { BrewButton, BrewIconButton, BrewWideButton } from "./BrewButton";
import { BrewNote, BrewTitle } from "./BrewText";
import { BrewWindow } from "./BrewWindow";
import { SymbolPicker } from "@/components/SymbolPicker";
import { GuidedCard } from "./GuidedCard";
import { MoreDetails } from "./MoreDetails";
import { QuestionBox } from "./QuestionBox";
import { StepBar } from "./StepBar";

const ANSWER =
  "[data-question] :is(input, textarea, select, [contenteditable=true], [aria-pressed=true])";

interface HomebrewGuideProps {
  campaignId: string;
  kind: HomebrewKind;
  entry: CatalogEntry;
  catalog: OrdemCatalog;
  context: PartContext;
  bookEntries: readonly CatalogEntry[];
  onLeave: () => void;
  onRemove: () => void;
}

const stepOf = ({ step }: CreatedValues) => (step ? Number(step) : null);

export function HomebrewGuide({
  campaignId,
  kind,
  entry,
  catalog,
  context,
  bookEntries,
  onLeave,
  onRemove,
}: HomebrewGuideProps) {
  const phone = useMediaQuery("(max-width: 760px)");
  const { update } = useHomebrewActions(campaignId);
  const [values, setValues] = useState(() => startingValues(kind, homebrewValues(entry)));
  const [saved, setSaved] = useState(values);
  const [version, setVersion] = useState(0);
  const [typing, setTyping] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  const parts = partsOf(kind, context);
  const keys = ["name", ...parts.map(({ key }) => key), "text"];
  const reached = stepOf(values);
  const draft = reached !== null;
  const [open, setOpen] = useState<string | null>(() =>
    draft ? (keys[Math.min(reached, keys.length - 1)] ?? null) : null,
  );
  const page = useRef<HTMLDivElement>(null);
  const lastOpen = useRef<string | null>(null);

  const write = (
    next: CreatedValues,
    after: { onSuccess?: () => void; onSettled?: () => void } = {},
  ) => {
    setSaved(next);
    const { name, draft: isDraft, data } = homebrewData(next);
    update.mutate({ id: entry.id, draft: { name, draft: isDraft, data } }, after);
  };
  useDebouncedSave(values, saved, write);
  const json = useJsonDownload("homebrew", [campaignId])(
    "Baixar JSON",
    () => [writeHomebrew({ ...entry, ...homebrewData(values) }, catalog)],
    values.name?.trim() || entry.name,
  );

  useEffect(() => {
    const previous = lastOpen.current;
    lastOpen.current = open;
    if (!open) {
      page.current
        ?.querySelector<HTMLElement>(`[data-part="${previous}"]`)
        ?.focus({ preventScroll: true });
      return;
    }
    const box = page.current?.querySelector<HTMLElement>("[data-question]");
    if (!box) return;
    const target = draft ? null : page.current?.querySelector<HTMLElement>(ANSWER);
    (target ?? box.querySelector<HTMLElement>("h3"))?.focus({ preventScroll: true });
    if (phone) window.scrollTo(0, 0);
    else box.scrollIntoView({ block: "nearest" });
  }, [open, draft, phone]);

  const isClean = values === saved && !update.isPending && !update.isError;
  useLeaveWarning(!isClean);
  const leave = (next: CreatedValues, after: () => void) => {
    if (next === values && isClean) return after();
    setValues(next);
    write(next, { onSuccess: after });
  };
  const remove = () => {
    if (isClean) onRemove();
    else write(values, { onSettled: onRemove });
  };
  const change = (part: CreatedValues) => setValues((current) => ({ ...current, ...part }));

  const goTo = (key: string | null) => {
    if (key && draft) {
      const step = String(Math.max(reached, keys.indexOf(key)));
      if (step !== values.step) change({ step });
    }
    setTyping(null);
    setWrong(false);
    setOpen(key);
  };
  const toggle = (key: string) => {
    if (key !== open) goTo(key);
    else if (!draft) goTo(null);
  };
  const finish = () =>
    leave({ ...values, step: "" }, () => {
      onLeave();
      toast(`${values.name?.trim() || homebrewSpec(kind).singular} está na lista.`);
    });

  const index = open ? keys.indexOf(open) : -1;
  const isLast = index === keys.length - 1;
  const part = parts.find(({ key }) => key === open);
  const next = () => {
    if (part?.typed && typing?.trim() && part.typed.read(typing) === null) {
      setWrong(true);
      page.current?.querySelector<HTMLElement>("[data-question] [aria-invalid]")?.focus();
      return;
    }
    if (!draft) goTo(null);
    else if (isLast) finish();
    else goTo(keys[index + 1] ?? null);
  };
  const type = (text: string) => {
    const value = part?.typed?.read(text);
    setTyping(text);
    setWrong(false);
    if (part && value) setValues((current) => part.write(current, value));
  };
  const pick = (value: string) => {
    if (!part) return;
    setValues((current) => part.write(current, value));
    if (optionOf(part.options, value)) setTyping(null);
    setWrong(false);
  };
  const openOther = () => {
    if (!part) return;
    const known = optionOf(part.options, part.read(values));
    setTyping(known ? "" : answerOf(part, values).label);
    setWrong(false);
  };

  const nextButton = (
    <BrewButton
      tone="primary"
      className="ml-auto max-md:in-data-guide-nav:flex-1 max-md:in-data-guide-nav:min-h-[54px] max-md:in-data-guide-nav:text-[length:17px]"
      data-guide-next=""
      onClick={next}
    >
      {draft && isLast && <IconCheck aria-hidden="true" />}
      {!draft ? "Ok" : isLast ? "Terminar" : "Continuar"}
    </BrewButton>
  );
  const nav = (
    <>
      {draft && index > 0 && (
        <BrewButton
          tone="ghost"
          className="max-md:min-h-[54px] max-md:px-4.5 max-md:text-[length:17px]"
          onClick={() => goTo(keys[index - 1] ?? null)}
        >
          Voltar
        </BrewButton>
      )}
      {nextButton}
    </>
  );
  const inWindow = phone && !draft;
  const question = open && (
    <QuestionBox
      key={`${open}-${version}`}
      kind={kind}
      partKey={open}
      part={part}
      values={values}
      typing={typing}
      wrong={wrong}
      titled={!inWindow}
      onValues={change}
      onType={type}
      onPick={pick}
      onOther={openOther}
      onNext={next}
    >
      {!phone && (
        <div className="flex items-center gap-2" data-box-nav="">
          {nav}
        </div>
      )}
      {inWindow && (
        <BrewWideButton tone="primary" onClick={next}>
          Ok
        </BrewWideButton>
      )}
    </QuestionBox>
  );

  const step = draft ? { current: index + 1, count: keys.length } : undefined;
  const settled = update.isError ? NOT_SAVED : SAVED_ON_ACCOUNT;
  const status = update.isPending ? SAVING : values === saved ? settled : EDITING;
  const hasText = plainText(values[GUIDES[kind].textKey] ?? "").trim() !== "";
  const phoneSteps = phone && draft;

  return (
    <div
      ref={page}
      className="w-full max-w-[680px] mx-auto text-text max-md:mb-3.5"
      data-guide-page=""
      data-guide-steps={phoneSteps || undefined}
      role="region"
      aria-label={values.name?.trim() || newEntryName(kind)}
    >
      <div className="flex items-center gap-3 m-[12px_0_16px] max-md:m-[0_0_14px]">
        <BrewIconButton aria-label="Voltar para a lista" onClick={() => leave(values, onLeave)}>
          <IconArrowLeft aria-hidden="true" />
        </BrewIconButton>
        <BrewTitle>{hasText ? homebrewSpec(kind).singular : newEntryName(kind)}</BrewTitle>
        {phoneSteps && step && (
          <BrewNote className="ml-auto flex-none" role="status">
            Passo {step.current} de {step.count}
          </BrewNote>
        )}
      </div>
      {phoneSteps && step && (
        <>
          <div className="mb-6.5">
            <StepBar {...step} />
          </div>
          {question}
          <h2 className="m-[34px_0_12px] [font:700_var(--text-lg)/1.25_var(--font-sans)] text-muted">
            Sua carta até agora
          </h2>
        </>
      )}
      <GuidedCard
        kind={kind}
        parts={parts}
        values={values}
        open={open}
        reached={reached ?? keys.length}
        step={phone ? undefined : step}
        question={phone ? undefined : question}
        symbol={
          kind === "ritual" && (
            <SymbolPicker
              name={values.name?.trim() ?? ""}
              element={values.element ?? null}
              symbol={values.symbol ?? ""}
              image={values.imageAssetId}
              rituals={catalog.rituals}
              onPick={(symbol) => change({ symbol })}
            />
          )
        }
        onOpen={toggle}
      />
      {!draft && (
        <MoreDetails
          key={version}
          kind={kind}
          values={values}
          onValues={change}
          catalog={catalog}
          resource={context.resource}
          bookEntries={bookEntries}
          textOpen={open === "text"}
          onReplace={(replaced) => {
            setValues(replaced);
            setVersion(version + 1);
          }}
        />
      )}
      {update.isError && (
        <PanelError className="mt-4.5" role="alert">
          {describeError(update.error)}
        </PanelError>
      )}
      <footer
        className="flex items-center gap-2 mt-4.5 pt-3.5 border-0 border-t border-solid border-line"
        data-guide-end=""
      >
        <BrewButton
          tone="ghost"
          className="flex-none max-md:max-xs:whitespace-nowrap"
          onClick={remove}
        >
          <IconTrash aria-hidden="true" />
          Apagar
        </BrewButton>
        <BrewButton tone="ghost" className="flex-none" onClick={json.onSelect}>
          <IconDownload aria-hidden="true" />
          <span className="max-md:sr-only">{json.label}</span>
        </BrewButton>
        <span
          className="flex-1 min-w-0 text-center [font:500_var(--text-xs)/1.35_var(--font-sans)] text-muted"
          aria-live="polite"
        >
          {status}
        </span>
        <BrewButton
          tone={draft ? "secondary" : "primary"}
          className="flex-none max-md:max-xs:whitespace-nowrap"
          onClick={() => leave(values, onLeave)}
        >
          {!draft && <IconCheck aria-hidden="true" />}
          {draft ? "Completar depois" : "Pronto"}
        </BrewButton>
      </footer>
      {phoneSteps && (
        <nav
          className="fixed inset-x-0 bottom-0 z-6 flex gap-2.5 pt-2.5 px-4 pb-[calc(10px+env(safe-area-inset-bottom))] border-0 border-t border-solid border-line bg-surface"
          aria-label="Passos"
          data-guide-nav=""
        >
          {nav}
        </nav>
      )}
      {inWindow && (
        <BrewWindow
          open={open !== null}
          title={
            part?.question ?? (open === "name" ? NAME_QUESTION.question : GUIDES[kind].question)
          }
          firstFocus={ANSWER}
          onClose={() => goTo(null)}
        >
          {question}
        </BrewWindow>
      )}
    </div>
  );
}
