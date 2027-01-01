import { SmallButton } from "@/components/SmallButton";

export interface ConditionHint {
  name: string;
  text: string;
}

interface ConditionHintsProps {
  hints: readonly ConditionHint[];
  ignored: readonly string[];
  when: string;
  onToggle: (name: string) => void;
}

export function ConditionHints({ hints, ignored, when, onToggle }: ConditionHintsProps) {
  if (hints.length === 0) return null;
  return (
    <ul className="grid gap-1.5 m-0 p-0 list-none" aria-label="Condições que mudam a rolagem">
      {hints.map(({ name, text }) => (
        <li
          key={name}
          className="group/hint flex items-center justify-between gap-3 min-w-0"
          data-ignored={ignored.includes(name) || undefined}
        >
          <span className="min-w-0 wrap-anywhere [font:400_var(--text-sm)/1.4_var(--font-sans)] text-text group-data-ignored/hint:text-muted group-data-ignored/hint:line-through">
            {text}
          </span>
          <SmallButton
            aria-label={`Ignorar ${name} ${when}`}
            aria-pressed={ignored.includes(name)}
            onClick={() => onToggle(name)}
          >
            Ignorar
          </SmallButton>
        </li>
      ))}
    </ul>
  );
}
