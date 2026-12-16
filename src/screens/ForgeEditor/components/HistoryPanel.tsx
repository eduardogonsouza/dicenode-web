import { FORGE_EDITOR_PANEL_TITLE } from "@/components/forgeEditorClasses";

const FORGE_EDITOR_HISTORY = [
  "flex flex-col [&_[data-history-step]]:w-full [&_[data-history-step]]:py-[7px] [&_[data-history-step]]:px-2",
  "[&_[data-history-step]]:text-left [&_[data-history-step]]:[font:400_var(--text-sm)/1.2_var(--font-sans)]",
  "[&_[data-history-step]]:text-text [&_[data-history-step]]:cursor-pointer [&_[data-history-step]]:rounded-sm",
  "[&_[data-history-step]]:[transition:background-color_var(--duration-state)_var(--ease-out)]",
  "[&_[data-history-step]:hover:not([aria-current=step])]:bg-hover [&_[data-history-step][aria-current=step]]:text-text",
  "[&_[data-history-step][aria-current=step]]:bg-brand-soft",
  "[&_[data-history-step][aria-current=step]]:[box-shadow:inset_0_0_0_1px_var(--brand)]",
  "[&_[data-history-step][data-future]:not([aria-current=step])]:text-muted",
  "[&_[data-history-step]:focus-visible]:[outline:2px_solid_var(--brand)]",
  "[&_[data-history-step]:focus-visible]:[outline-offset:-2px]",
].join(" ");

interface HistoryPanelProps {
  entries: readonly string[];
  index: number;
  onJump: (index: number) => void;
}

export function HistoryPanel({ entries, index, onJump }: HistoryPanelProps) {
  return (
    <>
      <h2 className={FORGE_EDITOR_PANEL_TITLE}>Histórico</h2>
      <ol className={FORGE_EDITOR_HISTORY} aria-label="Histórico">
        {entries.map((label, step) => (
          <li key={`${step}-${label}`}>
            <button
              data-history-step=""
              type="button"
              aria-current={step === index ? "step" : undefined}
              data-future={step > index || undefined}
              onClick={() => onJump(step)}
            >
              {label}
            </button>
          </li>
        ))}
      </ol>
    </>
  );
}
