import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { ElementGlow } from "@/components/ElementGlow";
import { EntryPhoto } from "@/components/EntryCard";
import { EntryMenu } from "@/components/EntryMenu";
import { useAssetUrl } from "@/components/ImageField";
import type { MenuOption } from "@/components/OptionsMenu";
import { Stepper } from "@/components/Stepper";
import { TextButton } from "@/components/TextButton";
import type { CharacterData } from "@/types/character";
import { effortLeft, effortUnit } from "@/utils/characters/spending";
import { elementColor } from "@/utils/ordem/skills";

type Facts = ReadonlyArray<readonly [string, string | undefined]>;

interface MagicCardProps {
  name: string;
  detail: ReactNode;
  text: ReactNode;
  facts?: Facts;
  image?: string;
  symbol?: ReactNode;
  backdrop?: ReactNode;
  element?: string | null;
  menu: readonly MenuOption[];
  foot?: ReactNode;
}

interface SpendFootProps {
  cost: number | string;
  unit: string;
  available: number;
  verb: string;
  onSpend: (amount: number) => void;
}

function LongText({ children }: { children: ReactNode }) {
  const text = useRef<HTMLDivElement>(null);
  const [long, setLong] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const element = text.current;
    if (!element || open) return;
    const observer = new ResizeObserver(() =>
      setLong(element.scrollHeight > element.clientHeight + 1),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [open, children]);
  return (
    <div>
      <div
        ref={text}
        className="text-[length:var(--text-lg)] leading-[1.5] font-normal whitespace-pre-line wrap-anywhere [&_p]:m-0 [&>*+*]:mt-1 not-data-open:not-in-disabled:line-clamp-4 not-data-open:not-in-disabled:max-h-[102px]"
        data-open={open || undefined}
      >
        {children}
      </div>
      {(long || open) && (
        <TextButton aria-expanded={open} onClick={() => setOpen((value) => !value)}>
          {open ? "Ler menos" : "Ler tudo"}
        </TextButton>
      )}
    </div>
  );
}

export function SpendFoot({ cost, unit, available, verb, onSpend }: SpendFootProps) {
  const [chosen, setChosen] = useState(1);
  const fixed = typeof cost === "number";
  const amount = fixed ? cost : Math.max(1, Math.min(chosen, available));
  const missing = amount - available;
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 min-h-11 pt-3 border-t border-line text-[length:var(--text-md)] leading-[1.35]"
      data-ready={missing <= 0 || undefined}
    >
      <span className="flex items-center gap-2.5 min-w-0 wrap-anywhere font-bold not-in-data-ready:text-muted">
        <i
          className="flex-none size-[9px] rotate-45 in-data-ready:bg-text not-in-data-ready:border not-in-data-ready:border-muted"
          aria-hidden="true"
        />
        {fixed ? (cost > 0 ? `${cost} ${unit}` : "Sem custo") : cost}
      </span>
      {missing > 0 ? (
        <span className="text-[length:var(--text-sm)] text-muted">
          {missing === 1 ? "Falta" : "Faltam"} {missing} {unit}
        </span>
      ) : (
        <span className="flex items-center gap-3 ml-auto">
          {!fixed && (
            <Stepper
              label={`quanto gastar, em ${unit}`}
              canLower={amount > 1}
              canRaise={amount < available}
              onLower={() => setChosen(amount - 1)}
              onRaise={() => setChosen(amount + 1)}
            >
              <span
                className="min-w-7 text-center [font:400_var(--text-lg)/1_var(--font-stencil)]"
                aria-live="polite"
              >
                {amount}
              </span>
            </Stepper>
          )}
          <Button className="min-w-31 leading-[1.35]" onClick={() => onSpend(amount)}>
            {verb}
          </Button>
        </span>
      )}
    </div>
  );
}

export function MagicCard({
  name,
  detail,
  text,
  facts = [],
  image,
  symbol,
  backdrop,
  element,
  menu,
  foot,
}: MagicCardProps) {
  const imageUrl = useAssetUrl(image);
  const shownFacts = facts.filter(([, value]) => value);
  return (
    <article
      className="relative isolate grid grid-cols-1 not-data-foot:gap-2 data-foot:gap-3 min-w-0 p-4 bg-surface border border-line data-element:border-[color-mix(in_oklab,var(--element)_60%,var(--line))] rounded-md [font-family:var(--font-sans)] text-[length:var(--text-md)] font-medium leading-[1.35] text-text"
      aria-label={name}
      data-foot={foot ? "" : undefined}
      data-element={element || undefined}
      style={element ? ({ "--element": elementColor(element) } as CSSProperties) : undefined}
    >
      {backdrop}
      {element && <ElementGlow />}
      <header className="flex items-start justify-between gap-2">
        {symbol}
        <div className="flex-1 min-w-0 self-center">
          <h3 className="m-0 wrap-anywhere text-[length:var(--text-touch)] font-bold leading-[1.2] text-balance">
            {name}
          </h3>
          <p className="flex items-baseline gap-[7px] m-0 mt-1 text-[length:var(--text-md)] font-medium text-muted">
            {detail}
          </p>
        </div>
        <div className="flex-none -mt-1 -mr-1">
          <EntryMenu name={name} options={menu} />
        </div>
      </header>
      {text && <LongText>{text}</LongText>}
      {imageUrl && <EntryPhoto url={imageUrl} name={name} className="mt-2 justify-self-start" />}
      {shownFacts.length > 0 && (
        <dl className="grid grid-cols-3 max-xs:grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2 m-0">
          {shownFacts.map(([label, value]) => (
            <div
              key={label}
              className="min-w-0 max-xs:data-long-word:col-span-2"
              data-long-word={/\S{12}/.test(value ?? "") || undefined}
            >
              <dt className="text-[length:var(--text-xs)] text-muted font-semibold">{label}</dt>
              <dd className="m-0 mt-0.5 wrap-anywhere text-[length:var(--text-md)] font-bold">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {foot}
    </article>
  );
}

export function EffortLeft({ data }: { data: CharacterData }) {
  return (
    <span className="block text-[length:var(--text-sm)] leading-[1.35]">
      {effortLeft(data)} {effortUnit(data)} para gastar
    </span>
  );
}

export function MagicList({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul className="m-0 p-0 list-none grid grid-cols-1 gap-3" aria-label={label}>
      {children}
    </ul>
  );
}
