import { IconFile, IconSearch, IconSword, type Icon } from "@tabler/icons-react";
import { useState } from "react";
import { toast } from "sonner";
import { BarLimitsCard, NumbersCard, RollsCard, type BlockUpdate } from "@/components/BlockCards";
import { ConfirmDialog } from "@/components/Dialog";
import {
  FREE_MODELS,
  freeGuide,
  modelEdited,
  pickModel,
  type FreeChoices,
  type FreeModel,
} from "@/utils/systems/guides/free";
import { OptionCard, OptionList } from "./OptionList";
import type { GuideStepProps } from "./SystemWizard";

const MODEL_ICONS: Record<FreeModel, Icon> = {
  heroes: IconSword,
  investigation: IconSearch,
  empty: IconFile,
};

const MODELS = Object.keys(MODEL_ICONS) as FreeModel[];

function modelNote({ numbers, rolls }: (typeof FREE_MODELS)[FreeModel]) {
  const names = [...numbers, ...rolls].map(({ name }) => name);
  return names.length > 0 ? names.join(", ") : "Sem números nem rolagens";
}

function ModelStep({
  choices,
  onChange,
}: Pick<GuideStepProps<FreeChoices>, "choices" | "onChange">) {
  const [asked, setAsked] = useState<FreeModel | null>(null);
  const pick = (model: FreeModel) => {
    toast.dismiss();
    setAsked(null);
    onChange((current) => pickModel(current, model));
  };
  const choose = (model: FreeModel) => {
    if (model === choices.model) return;
    if (modelEdited(choices)) setAsked(model);
    else pick(model);
  };
  return (
    <>
      <ConfirmDialog
        open={asked !== null}
        onOpenChange={() => setAsked(null)}
        title="Trocar de modelo?"
        description="O que você mudou nas barras, nos números e nas rolagens será apagado."
        confirmLabel="Apagar e trocar"
        cancelLabel="Manter"
        tone="danger"
        onConfirm={() => asked && pick(asked)}
      />
      <OptionList label="Modelos">
        {MODELS.map((key) => {
          const model = FREE_MODELS[key];
          return (
            <OptionCard
              key={key}
              name={model.name}
              detail={model.bars.map(({ name, max }) => `${name} ${max}`).join(", ")}
              note={modelNote(model)}
              icon={MODEL_ICONS[key]}
              chosen={key === choices.model}
              onChoose={() => choose(key)}
            />
          );
        })}
      </OptionList>
    </>
  );
}

export function FreeSteps({ step, choices, onChange }: GuideStepProps<FreeChoices>) {
  const data = freeGuide.build(choices, []);
  const update: BlockUpdate = (change) =>
    onChange((current) => {
      const { bars, numbers, rolls } = change(freeGuide.build(current, []));
      return { ...current, bars, numbers, rolls };
    });
  if (step === 0) return <ModelStep choices={choices} onChange={onChange} />;
  if (step === 1) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 items-start gap-4">
        <BarLimitsCard data={data} onChange={update} />
        <NumbersCard data={data} onChange={update} />
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 max-w-[720px]">
      <RollsCard data={data} onChange={update} />
    </div>
  );
}
