import { IconDice5, IconPencil } from "@tabler/icons-react";
import { useEffect, useRef, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { ElementMark } from "@/components/ElementMark";
import { FieldTextarea } from "@/components/FieldInput";
import { Select } from "@/components/FormControls";
import { RichField } from "@/components/RichField";
import type { CreatedValues } from "@/types/character";
import type { HomebrewKind } from "@/types/ordem";
import {
  answerOf,
  drawName,
  GUIDES,
  NAME_QUESTION,
  optionOf,
  TEXT_HINT,
  type Part,
} from "@/utils/campaigns/homebrew/questions";
import { homebrewSpec } from "@/utils/catalog/source";
import { isConfirmingEnter } from "@/utils/keys";
import { readDoc } from "@/utils/richDoc";
import { BrewButton } from "./BrewButton";
import { BrewInput } from "./BrewInput";

const LONG_LABEL = 9;

const isLong = ({ label }: { label: string }) => label.length > LONG_LABEL;

function OptionButton({ className = "", ...props }: ComponentProps<typeof BrewButton>) {
  return (
    <BrewButton
      className={`
        px-3.5 max-md:min-h-[54px] max-md:px-2 max-md:text-[length:var(--text-control)]
        md:in-data-long:text-[length:var(--text-lg)] md:in-data-long:leading-[1.55]
        aria-pressed:not-hover:bg-brand-soft aria-pressed:shadow-[inset_0_0_0_1px_var(--brand)]
        aria-pressed:hover:not-disabled:not-aria-disabled:bg-[#b026ff40] aria-pressed:[&_svg]:text-brand-ink
        ${className}
      `}
      {...props}
    />
  );
}

interface OwnValueProps {
  part: Part;
  values: CreatedValues;
  typing: string;
  wrong: boolean;
  onType: (text: string) => void;
  onPick: (value: string) => void;
}

function OwnValue({ part, values, typing, wrong, onType, onPick }: OwnValueProps) {
  const box = useRef<HTMLLabelElement>(null);
  useEffect(() => {
    box.current?.querySelector<HTMLElement>("input, select")?.focus({ preventScroll: true });
  }, [wrong]);

  const { more } = part;
  const taken = part.taken?.(values);
  return (
    <>
      <label
        ref={box}
        className="grid gap-1.5 [font:600_var(--text-xs)/1.35_var(--font-sans)] text-text md:max-w-[320px]"
      >
        {more?.label ?? "Digite o valor"}
        {more ? (
          <Select
            className="w-full not-hover:not-focus-visible:border-line-strong max-md:[--field-height:54px]"
            value={part.read(values)}
            options={more.options.filter(({ value }) => value !== taken)}
            onChange={(event) => onPick(event.target.value)}
          />
        ) : (
          <BrewInput
            value={typing}
            placeholder={`Por exemplo: ${part.typed?.example}`}
            maxLength={24}
            aria-invalid={wrong || undefined}
            aria-describedby={wrong ? "brew-wrong" : undefined}
            onChange={(event) => onType(event.target.value)}
          />
        )}
      </label>
      {!more && wrong && (
        <p
          id="brew-wrong"
          className="m-0 -mt-1 [font:600_var(--text-md)/1.35_var(--font-sans)] text-text"
          role="alert"
        >
          Não entendi esse valor. Escreva como {part.typed?.example}.
        </p>
      )}
    </>
  );
}

interface OptionsProps extends Omit<OwnValueProps, "typing"> {
  typing: string | null;
  onOther: () => void;
}

function Options({ part, values, typing, onOther, ...own }: OptionsProps) {
  const answer = answerOf(part, values);
  const taken = part.taken?.(values);
  const options = part.options.filter(({ value }) => value !== taken);
  const known = optionOf(options, part.read(values));
  const isOther = !known && part.read(values) !== "";
  const open = typing !== null;
  const otherLabel = part.more?.label ?? "Outro valor";
  return (
    <>
      <div
        className="flex flex-wrap gap-2 max-md:grid max-md:grid-cols-3 max-md:data-long:grid-cols-2 max-md:gap-2.5"
        data-long={options.some(isLong) || undefined}
        data-options=""
      >
        {options.map((option) => (
          <OptionButton
            key={option.value}
            aria-pressed={!open && option === known}
            onClick={() => own.onPick(option.value)}
          >
            {option.element && <ElementMark element={option.element} />}
            {option.label}
          </OptionButton>
        ))}
        {(part.typed ?? part.more) && (
          <OptionButton
            className="max-md:col-span-full"
            aria-pressed={open || isOther}
            aria-expanded={open}
            onClick={onOther}
          >
            <IconPencil aria-hidden="true" />
            {isOther && !open ? answer.label : otherLabel}
          </OptionButton>
        )}
      </div>
      {open && <OwnValue part={part} values={values} typing={typing} {...own} />}
    </>
  );
}

interface QuestionBoxProps extends Omit<OptionsProps, "part"> {
  kind: HomebrewKind;
  partKey: string;
  part: Part | undefined;
  titled?: boolean;
  onValues: (change: CreatedValues) => void;
  onNext: () => void;
  children: ReactNode;
}

export function QuestionBox({
  kind,
  partKey,
  part,
  titled = true,
  onValues,
  onNext,
  children,
  ...options
}: QuestionBoxProps) {
  const { question, hint } = questionOf(kind, partKey, part);
  const confirm = (event: KeyboardEvent) => {
    if (!isConfirmingEnter(event) || !(event.target instanceof HTMLInputElement)) return;
    event.preventDefault();
    onNext();
  };

  return (
    <section
      className="grid gap-3 text-text md:p-5 md:border-2 md:border-solid md:border-brand md:rounded-md md:bg-bg max-md:gap-4 [scroll-margin:80px_0_16px] motion-safe:animate-screen-in"
      data-question={partKey}
      aria-label={question}
      onKeyDown={confirm}
      role="presentation"
    >
      {titled && (
        <h3
          className={`
            m-0 [font:700_var(--text-vital)/1.3_var(--font-sans)] text-balance focus:[outline:none]
            max-md:text-[length:27px] max-md:font-extrabold max-md:leading-[1.15] max-md:tracking-[-0.02em]
          `}
          tabIndex={-1}
        >
          {question}
        </h3>
      )}
      <p
        className={`
          m-0 -mt-1.5 [font:400_var(--text-lg)/1.5_var(--font-sans)] text-muted
          max-md:text-[length:var(--text-control)] max-md:font-medium max-md:leading-[1.45]
        `}
      >
        {hint}
      </p>
      {part && <Options part={part} {...options} />}
      {partKey === "name" && (
        <div className="flex items-end gap-2 max-md:flex-col max-md:items-stretch max-md:gap-2.5">
          <BrewInput
            aria-label="Nome"
            value={options.values.name ?? ""}
            placeholder={`${homebrewSpec(kind).singular} sem nome`}
            maxLength={60}
            onChange={(event) => onValues({ name: event.target.value })}
          />
          <BrewButton
            className="max-md:min-h-[50px]"
            onClick={() => onValues({ name: drawName(kind) })}
          >
            <IconDice5 aria-hidden="true" />
            Sortear
          </BrewButton>
        </div>
      )}
      {partKey === "text" && <TextAnswer kind={kind} values={options.values} onValues={onValues} />}
      {children}
    </section>
  );
}

function questionOf(kind: HomebrewKind, partKey: string, part: Part | undefined) {
  if (part) return part;
  return partKey === "name" ? NAME_QUESTION : { question: GUIDES[kind].question, hint: TEXT_HINT };
}

function TextAnswer({
  kind,
  values,
  onValues,
}: Pick<QuestionBoxProps, "kind" | "values" | "onValues">) {
  const { textKey, sample } = GUIDES[kind];
  const value = values[textKey] ?? "";
  const shared = { value, placeholder: `Por exemplo: ${sample}` };
  if (readDoc(value)) {
    return (
      <RichField {...shared} label="O que faz" onChange={(text) => onValues({ [textKey]: text })} />
    );
  }
  return (
    <FieldTextarea
      {...shared}
      className="w-full min-h-[120px] py-2.5 px-3 leading-[1.55] max-md:min-h-[150px] not-hover:not-focus-visible:border-line-strong"
      aria-label="O que faz"
      onChange={(event) => onValues({ [textKey]: event.target.value })}
    />
  );
}
