import { IconAlertTriangle, IconChevronRight, IconLock } from "@tabler/icons-react";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import type { CrisAgent } from "@/hooks/characters/useCrisImport";
import { firstLetter } from "@/utils/format";

const STEPS =
  "flex flex-none items-center gap-2 m-0 p-0 list-none [font:600_var(--text-sm)/1.2_var(--font-sans)] text-muted [&_[aria-current]]:text-text [&_svg]:size-4";
const GUIDE = "grid content-start gap-4 m-0 p-0 list-none";
const GUIDE_STEP = "grid grid-cols-[28px_minmax(0,1fr)] gap-3";
const GUIDE_NUMBER =
  "grid place-items-center size-7 [font:400_var(--text-lg)/1_var(--font-stencil)] text-text bg-raised rounded-sm";
const GUIDE_TEXT =
  "grid gap-0.5 [font:400_var(--text-md)/1.45_var(--font-sans)] text-muted [&_b]:font-semibold [&_b]:text-text";
const PRIVATE_SAMPLE =
  "flex items-center gap-2.5 mt-1.5 py-2 px-3 [font:500_var(--text-sm)/1.4_var(--font-sans)] text-text bg-bg border border-line rounded-sm [&_svg]:size-[18px]";
const PRIVATE_SWITCH =
  "relative w-8 h-[18px] ml-auto bg-line-strong rounded-full before:absolute before:top-[3px] before:left-[3px] before:size-3 before:content-[''] before:bg-muted before:rounded-full";
const GRID = "grid grid-cols-4 max-md:grid-cols-3 max-sm:grid-cols-2 gap-3 m-0 p-0 list-none";
const CARD =
  "flex flex-col min-w-0 overflow-hidden bg-raised border border-line rounded-md data-waiting:opacity-50";
const PICTURE =
  "relative grid place-items-center w-full aspect-[4/5] overflow-hidden text-muted bg-surface [&_img]:size-full [&_img]:object-cover";
const PICTURE_SHADE =
  "absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(transparent,#000000d9)] pointer-events-none";
const PICTURE_INITIALS = "[font:400_var(--text-2xl)/1_var(--font-stencil)] text-text";
const SEAL =
  "absolute bottom-2.5 left-3 flex items-baseline gap-1 [font:400_var(--text-xl)/1_var(--font-stencil)] text-text [&_small]:[font:600_var(--text-xs)/1_var(--font-sans)]";
const CARD_TEXT =
  "grid flex-1 grid-rows-[auto_1fr_auto] gap-1 py-3 px-3 wrap-break-word [&_b]:[font:700_var(--text-lg)/1.25_var(--font-sans)] [&>span]:[font:500_var(--text-sm)/1.35_var(--font-sans)] [&>span]:text-muted max-lg:[&>span]:min-h-[2lh]";
const BONE =
  "bg-[linear-gradient(90deg,var(--line)_25%,var(--line-strong)_50%,var(--line)_75%)] bg-[length:200%_100%] motion-safe:animate-forge-template-shimmer";
const BONE_PICTURE = `${BONE} w-full aspect-[4/5]`;
const BONE_LINE = `${BONE} inline-block h-3 align-middle rounded-full`;
const BONE_NAME = `${BONE_LINE} w-3/5`;
const BONE_LINEAGE = `${BONE_LINE} w-full`;
const PROGRESS = "grid gap-2 [font:500_var(--text-md)/1.3_var(--font-sans)]";
const PROGRESS_TRACK =
  "block h-1.5 overflow-hidden bg-line rounded-full before:block before:w-(--done) before:h-full before:content-[''] before:bg-text before:rounded-full before:[transition:width_var(--duration-moment)_var(--ease-out)]";

const STEP_NAMES = ["Links", "Conferir", "Pronto"];

export function ImportSteps({ current }: { current: number }) {
  return (
    <ol className={STEPS} aria-label="Etapas">
      {STEP_NAMES.map((name, index) => (
        <Fragment key={name}>
          {index > 0 && (
            <li aria-hidden="true">
              <IconChevronRight />
            </li>
          )}
          <li aria-current={index === current ? "step" : undefined}>{name}</li>
        </Fragment>
      ))}
    </ol>
  );
}

function GuideStep({ number, children }: { number: number; children: ReactNode }) {
  return (
    <li className={GUIDE_STEP}>
      <span className={GUIDE_NUMBER} aria-hidden="true">
        {number}
      </span>
      <div className={GUIDE_TEXT}>{children}</div>
    </li>
  );
}

export function LinkGuide() {
  return (
    <ol className={GUIDE} aria-label="Como pegar o link">
      <GuideStep number={1}>
        <b>Abra a ficha no C.R.I.S.</b>
        <span>Uma aba para cada agente.</span>
      </GuideStep>
      <GuideStep number={2}>
        <b>Desligue “Ficha privada”</b>
        <span>Fica nas configurações da ficha.</span>
        <span className={PRIVATE_SAMPLE} aria-hidden="true">
          <IconLock />
          Ficha privada
          <span className={PRIVATE_SWITCH} />
        </span>
      </GuideStep>
      <GuideStep number={3}>
        <b>Copie o endereço da página</b>
        <span>Cole aqui, um embaixo do outro.</span>
      </GuideStep>
    </ol>
  );
}

export function Gallery({ children }: { children: ReactNode }) {
  return <ul className={GRID}>{children}</ul>;
}

export function AgentCard({
  agent: { result, photoUrl },
  children,
}: {
  agent: CrisAgent;
  children?: ReactNode;
}) {
  const { klass, trail, progression } = result.data;
  return (
    <li className={CARD}>
      <div className={PICTURE}>
        {photoUrl ? (
          <>
            <img src={photoUrl} alt={`Foto de ${result.name}`} />
            <span className={PICTURE_SHADE} />
          </>
        ) : (
          <span className={PICTURE_INITIALS} aria-hidden="true">
            {firstLetter(result.name)}
          </span>
        )}
        <span className={SEAL}>
          <small>NEX</small>
          {progression.nex}%
        </span>
      </div>
      <div className={CARD_TEXT}>
        <b>{result.name}</b>
        <span>{[klass?.label, trail?.label].filter(Boolean).join(" · ")}</span>
        {children}
      </div>
    </li>
  );
}

export function LoadingCard({ isWaiting }: { isWaiting: boolean }) {
  return (
    <li className={CARD} data-waiting={isWaiting || undefined} aria-hidden="true">
      <div className={BONE_PICTURE} />
      <div className={CARD_TEXT}>
        <b>
          <span className={BONE_NAME} />
        </b>
        <span>
          <span className={BONE_LINEAGE} />
        </span>
      </div>
    </li>
  );
}

export function FailedCard() {
  return (
    <li className={CARD}>
      <div className={PICTURE}>
        <IconAlertTriangle aria-hidden="true" />
      </div>
      <div className={CARD_TEXT}>
        <b>Não veio</b>
      </div>
    </li>
  );
}

export function ImportProgress({
  label,
  done,
  total,
}: {
  label: string;
  done: number;
  total: number;
}) {
  return (
    <div className={PROGRESS}>
      <span role="status">{`${label} ${done} de ${total}`}</span>
      <span
        className={PROGRESS_TRACK}
        style={{ "--done": `${(done / total) * 100}%` } as CSSProperties}
      />
    </div>
  );
}
