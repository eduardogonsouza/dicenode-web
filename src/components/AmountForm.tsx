import type { FormEvent } from "react";
import { damageTokens, type DamageTarget } from "@/components/damageTokens";
import { PanelButton } from "@/components/PanelButton";
import { PaperInput } from "@/components/PaperControls";

export function AmountForm(target: DamageTarget) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const field = event.currentTarget.elements.namedItem("amount");
    const amount = field instanceof HTMLInputElement ? field.valueAsNumber : NaN;
    if (Number.isFinite(amount) && amount > 0) {
      damageTokens(target, submitter?.getAttribute("value") === "heal" ? -amount : amount);
    }
  };
  return (
    <form className="flex items-center gap-2 [&>input]:flex-1" onSubmit={submit}>
      <PaperInput
        name="amount"
        type="number"
        inputMode="numeric"
        aria-label="Quantos pontos de dano ou cura"
        defaultValue={1}
        min={1}
      />
      <PanelButton type="submit" value="damage">
        Dano
      </PanelButton>
      <PanelButton type="submit" value="heal" secondary>
        Cura
      </PanelButton>
    </form>
  );
}
