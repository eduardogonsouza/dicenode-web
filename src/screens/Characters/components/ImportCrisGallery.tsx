import { IconAlertTriangle, IconChevronRight, IconLock } from "@tabler/icons-react";
import { Fragment, type CSSProperties, type ReactNode, type ComponentProps } from "react";
import type { CrisAgent } from "@/hooks/characters/useCrisImport";
import { firstLetter } from "@/utils/format";

const STEP_NAMES = ["Links", "Conferir", "Pronto"];

export function ImportSteps({ current }: { current: number }) {
  return (
    <ol
      className="flex flex-none items-center gap-2 m-0 p-0 list-none [font:600_var(--text-sm)/1.2_var(--font-sans)] text-muted [&_[aria-current]]:text-text [&_svg]:size-4"
      aria-label="Etapas"
    >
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
    <li className="grid grid-cols-[28px_minmax(0,1fr)] gap-3">
      <span
        className="grid place-items-center size-7 [font:400_var(--text-lg)/1_var(--font-stencil)] text-text bg-raised rounded-sm"
        aria-hidden="true"
      >
        {number}
      </span>
      <div className="grid gap-0.5 [font:400_var(--text-md)/1.45_var(--font-sans)] text-muted [&_b]:font-semibold [&_b]:text-text">
        {children}
      </div>
    </li>
  );
}

export function LinkGuide() {
  return (
    <ol className="grid content-start gap-4 m-0 p-0 list-none" aria-label="Como pegar o link">
      <GuideStep number={1}>
        <b>Abra a ficha no C.R.I.S.</b>
        <span>Uma aba para cada agente.</span>
      </GuideStep>
      <GuideStep number={2}>
        <b>Desligue “Ficha privada”</b>
        <span>Fica nas configurações da ficha.</span>
        <span
          className="flex items-center gap-2.5 mt-1.5 py-2 px-3 [font:500_var(--text-sm)/1.4_var(--font-sans)] text-text bg-bg border border-line rounded-sm [&_svg]:size-[18px]"
          aria-hidden="true"
        >
          <IconLock />
          Ficha privada
          <span className="relative w-8 h-[18px] ml-auto bg-line-strong rounded-full before:absolute before:top-[3px] before:left-[3px] before:size-3 before:content-[''] before:bg-muted before:rounded-full" />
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
  return (
    <ul className="grid grid-cols-4 max-md:grid-cols-3 max-sm:grid-cols-2 gap-3 m-0 p-0 list-none">
      {children}
    </ul>
  );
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
    <CardBox>
      <CardPicture>
        {photoUrl ? (
          <>
            <img src={photoUrl} alt={`Foto de ${result.name}`} />
            <span className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(transparent,#000000d9)] pointer-events-none" />
          </>
        ) : (
          <span
            className="[font:400_var(--text-2xl)/1_var(--font-stencil)] text-text"
            aria-hidden="true"
          >
            {firstLetter(result.name)}
          </span>
        )}
        <span className="absolute bottom-2.5 left-3 flex items-baseline gap-1 [font:400_var(--text-xl)/1_var(--font-stencil)] text-text [&_small]:[font:600_var(--text-xs)/1_var(--font-sans)]">
          <small>NEX</small>
          {progression.nex}%
        </span>
      </CardPicture>
      <CardText>
        <b>{result.name}</b>
        <span>{[klass?.label, trail?.label].filter(Boolean).join(" · ")}</span>
        {children}
      </CardText>
    </CardBox>
  );
}

export function LoadingCard({ isWaiting }: { isWaiting: boolean }) {
  return (
    <CardBox data-waiting={isWaiting || undefined} aria-hidden="true">
      <div className="bg-[linear-gradient(90deg,var(--line)_25%,var(--line-strong)_50%,var(--line)_75%)] bg-[length:200%_100%] motion-safe:animate-forge-template-shimmer w-full aspect-[4/5]" />
      <CardText>
        <b>
          <span className="bg-[linear-gradient(90deg,var(--line)_25%,var(--line-strong)_50%,var(--line)_75%)] bg-[length:200%_100%] motion-safe:animate-forge-template-shimmer inline-block h-3 align-middle rounded-full w-3/5" />
        </b>
        <span>
          <span className="bg-[linear-gradient(90deg,var(--line)_25%,var(--line-strong)_50%,var(--line)_75%)] bg-[length:200%_100%] motion-safe:animate-forge-template-shimmer inline-block h-3 align-middle rounded-full w-full" />
        </span>
      </CardText>
    </CardBox>
  );
}

export function FailedCard() {
  return (
    <CardBox>
      <CardPicture>
        <IconAlertTriangle aria-hidden="true" />
      </CardPicture>
      <CardText>
        <b>Não veio</b>
      </CardText>
    </CardBox>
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
    <div className="grid gap-2 [font:500_var(--text-md)/1.3_var(--font-sans)]">
      <span role="status">{`${label} ${done} de ${total}`}</span>
      <span
        className="block h-1.5 overflow-hidden bg-line rounded-full before:block before:w-(--done) before:h-full before:content-[''] before:bg-text before:rounded-full before:[transition:width_var(--duration-moment)_var(--ease-out)]"
        style={{ "--done": `${(done / total) * 100}%` } as CSSProperties}
      />
    </div>
  );
}

function CardBox({ children, ...props }: ComponentProps<"li">) {
  return (
    <li
      className="flex flex-col min-w-0 overflow-hidden bg-raised border border-line rounded-md data-waiting:opacity-50"
      {...props}
    >
      {children}
    </li>
  );
}

function CardPicture({ children }: { children: ReactNode }) {
  return (
    <div className="relative grid place-items-center w-full aspect-[4/5] overflow-hidden text-muted bg-surface [&_img]:size-full [&_img]:object-cover">
      {children}
    </div>
  );
}

function CardText({ children }: { children: ReactNode }) {
  return (
    <div className="grid flex-1 grid-rows-[auto_1fr_auto] gap-1 py-3 px-3 wrap-break-word [&_b]:[font:700_var(--text-lg)/1.25_var(--font-sans)] [&>span]:[font:500_var(--text-sm)/1.35_var(--font-sans)] [&>span]:text-muted max-lg:[&>span]:min-h-[2lh]">
      {children}
    </div>
  );
}
