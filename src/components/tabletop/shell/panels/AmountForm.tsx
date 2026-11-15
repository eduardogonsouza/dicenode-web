import type { FormEvent } from "react";
import { inputClass } from "@/components/PaperControls";
import styles from "@/styles/tabletop.module.scss";

interface AmountFormProps {
  onApply: (amount: number) => void;
}

export function AmountForm({ onApply }: AmountFormProps) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const field = event.currentTarget.elements.namedItem("amount");
    const amount = field instanceof HTMLInputElement ? field.valueAsNumber : NaN;
    if (Number.isFinite(amount) && amount > 0) {
      onApply(submitter?.getAttribute("value") === "heal" ? -amount : amount);
    }
  };
  return (
    <form className={styles.panelInline} onSubmit={submit}>
      <input
        name="amount"
        type="number"
        inputMode="numeric"
        aria-label="Quantos pontos"
        className={inputClass}
        defaultValue={1}
        min={1}
      />
      <button type="submit" value="damage" className={styles.panelInk}>
        Dano
      </button>
      <button type="submit" value="heal" className={styles.panelInk}>
        Cura
      </button>
    </form>
  );
}
