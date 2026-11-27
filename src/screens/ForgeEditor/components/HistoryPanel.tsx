import styles from "@/styles/forgeEditor.module.scss";

interface HistoryPanelProps {
  entries: readonly string[];
  index: number;
  onJump: (index: number) => void;
}

export function HistoryPanel({ entries, index, onJump }: HistoryPanelProps) {
  return (
    <>
      <h2 className={styles.forgeEditorPanelTitle}>Histórico</h2>
      <ol className={styles.forgeEditorHistory} aria-label="Histórico">
        {entries.map((label, step) => (
          <li key={`${step}-${label}`}>
            <button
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
