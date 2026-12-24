import { missingChoices, selectClass, selectOrigin } from "@/utils/characters/draft";
import { attributePointsLeft } from "@/utils/ordem/rules";
import { plural } from "@/utils/format";
import type { WizardDraft } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";

export const WIZARD_STEPS = ["Origem", "Classe", "Atributos", "Perícias", "Identidade"] as const;

const LATER_STEPS: readonly number[] = [2, 3];

export const canWait = (step: number) => LATER_STEPS.includes(step);

function missingSkills(draft: WizardDraft, catalog: OrdemCatalog): string | null {
  if (!catalog.findClass(draft.classId)) return "Escolha as perícias";
  const missing = missingChoices(draft, catalog);
  return missing > 0 ? `Escolha mais ${plural(missing, "perícia", "perícias")}` : null;
}

export function missingByStep(draft: WizardDraft, catalog: OrdemCatalog): (string | null)[] {
  const points = attributePointsLeft(draft.attributes);
  return [
    catalog.findOrigin(draft.originId) ? null : "Escolha uma origem",
    catalog.findClass(draft.classId) ? null : "Escolha uma classe",
    points > 0 ? `Distribua ${plural(points, "ponto", "pontos")}` : null,
    missingSkills(draft, catalog),
    draft.name.trim() ? null : "Dê um nome ao agente",
  ];
}

export function dropMissing(
  draft: WizardDraft,
  catalog: OrdemCatalog,
  previous: OrdemCatalog,
): { draft: WizardDraft; dropped: string[] } {
  const dropped: string[] = [];
  let kept = draft;
  if (draft.originId && !catalog.findOrigin(draft.originId)) {
    dropped.push(previous.findOrigin(draft.originId)?.name ?? "a origem escolhida");
    kept = selectOrigin(kept, null);
  }
  if (draft.classId && !catalog.findClass(draft.classId)) {
    dropped.push(previous.findClass(draft.classId)?.name ?? "a classe escolhida");
    kept = selectClass(kept, null);
  }
  return { draft: kept, dropped };
}
