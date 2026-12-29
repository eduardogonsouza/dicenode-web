import { IconChevronDown, IconPencil } from "@tabler/icons-react";
import type { ComponentProps, ReactNode } from "react";
import { ElementMark } from "@/components/ElementMark";
import type { CreatedValues } from "@/types/character";
import type { HomebrewKind } from "@/types/ordem";
import { answerOf, GUIDES, type Part } from "@/utils/campaigns/homebrew/questions";
import { homebrewSpec } from "@/utils/catalog/source";
import { plainText } from "@/utils/richDoc";
import { KindIcon } from "./KindIcon";
import { StepBar } from "./StepBar";

function PartButton({ className = "", ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={`
        w-full min-w-0 py-2.5 px-3 border border-solid rounded-md text-left cursor-pointer
        [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)]
        not-aria-expanded:not-data-ahead:text-text
        not-aria-expanded:not-data-ahead:not-hover:bg-raised
        not-aria-expanded:not-data-ahead:not-hover:border-line-strong
        data-ahead:border-dashed data-ahead:text-muted
        data-ahead:not-hover:bg-transparent data-ahead:not-hover:border-line-strong
        aria-expanded:text-text aria-expanded:not-hover:bg-brand-soft aria-expanded:not-hover:border-brand
        hover:bg-[#000] hover:border-brand
        focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2
        ${className}
      `}
      {...props}
    />
  );
}

function LineButton({ children, ...props }: Omit<ComponentProps<"button">, "className">) {
  return (
    <PartButton
      className={`
        flex items-center justify-between gap-3
        [&_svg]:flex-none [&_svg]:size-[1.3em] [&_svg]:text-brand-ink aria-expanded:[&_svg]:rotate-180
        [&_svg]:[transition:rotate_var(--duration-state)_var(--ease-out)]
      `}
      {...props}
    >
      {children}
      <IconPencil aria-hidden="true" />
    </PartButton>
  );
}

export interface GuidedCardProps {
  kind: HomebrewKind;
  parts: readonly Part[];
  values: CreatedValues;
  open: string | null;
  reached: number;
  step?: { current: number; count: number };
  question?: ReactNode;
  symbol?: ReactNode;
  onOpen: (key: string) => void;
}

export function GuidedCard({
  kind,
  parts,
  values,
  open,
  reached,
  step,
  question,
  symbol,
  onOpen,
}: GuidedCardProps) {
  const { singular } = homebrewSpec(kind);
  const text = plainText(values[GUIDES[kind].textKey] ?? "").trim();
  const buttonOf = (key: string, index: number) => ({
    "data-part": key,
    "data-ahead": index > reached || undefined,
    "aria-expanded": open === key,
    onClick: () => onOpen(key),
  });
  const isAsking = (key: string) => question !== undefined && open === key;

  return (
    <article
      className="grid content-start gap-3.5 p-5 border border-solid border-line-strong rounded-lg bg-surface text-text max-md:gap-2.5 max-md:p-4"
      data-guided=""
      aria-label="Sua carta"
    >
      <header className="flex items-center gap-2 [font:700_var(--text-sm)/1.35_var(--font-sans)] [&_svg]:size-5 [&_svg]:text-brand-ink">
        <KindIcon kind={kind} />
        <span className="flex-1">{singular}</span>
        {step && (
          <span className="text-muted" role="status">
            Passo {step.current} de {step.count}
          </span>
        )}
      </header>
      {step && <StepBar {...step} />}
      {isAsking("name") ? (
        question
      ) : (
        <LineButton {...buttonOf("name", 0)}>
          <h3 className="m-0 min-w-0 [font:700_var(--text-vital)/1.3_var(--font-sans)] text-balance wrap-anywhere max-md:text-[length:21px]">
            {values.name?.trim() || `${singular} sem nome`}
          </h3>
        </LineButton>
      )}
      {symbol}
      <div
        className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-2 max-md:grid-cols-2"
        data-facts=""
      >
        {parts.map((part, index) => {
          const { label, element } = answerOf(part, values);
          return (
            <PartButton key={part.key} className="grid gap-1" {...buttonOf(part.key, index + 1)}>
              <span className="[font:500_var(--text-xs)/1.35_var(--font-sans)] text-muted">
                {part.label}
              </span>
              <span
                className={`
                  flex items-center gap-2 min-w-0 [font:700_var(--text-control)/1.35_var(--font-sans)] wrap-anywhere
                `}
                data-value=""
              >
                {element && (
                  <ElementMark element={element} className="size-4 in-data-ahead:opacity-50" />
                )}
                {label}
                <IconChevronDown
                  className="flex-none size-[1.3em] ml-auto text-muted [transition:rotate_var(--duration-state)_var(--ease-out)] in-aria-expanded:rotate-180"
                  aria-hidden="true"
                />
              </span>
            </PartButton>
          );
        })}
      </div>
      {parts.some(({ key }) => isAsking(key)) && question}
      {isAsking("text") ? (
        question
      ) : (
        <LineButton {...buttonOf("text", parts.length + 1)}>
          <p
            className="m-0 min-w-0 [font:400_var(--text-lg)/1.5_var(--font-sans)] whitespace-pre-line wrap-anywhere data-empty:text-muted"
            data-empty={!text || undefined}
          >
            {text || GUIDES[kind].question}
          </p>
        </LineButton>
      )}
    </article>
  );
}
