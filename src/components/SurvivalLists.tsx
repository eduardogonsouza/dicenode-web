import { IconBackpack, IconSparkles } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { named, written } from "@/components/BlockCards";
import { readCount } from "@/components/CreateForm";
import { SheetList } from "@/components/SheetList";
import type { SurvivalSheetSession } from "@/hooks/characters/useBlockSheet";
import type { SurvivalSheet, SurvivalSkill } from "@/types/survival";
import { createId } from "@/utils/id";
import { labelOf } from "@/utils/systems/survival/rules";
import {
  BONUS_RANGE,
  MAX_GEAR,
  MAX_TALENTS,
  QUANTITY_RANGE,
  SKILL_KEYS,
} from "@/utils/systems/survival/schema";

interface SurvivalListProps {
  data: SurvivalSheet;
  book: ReactNode;
  onChange: SurvivalSheetSession["setData"];
}

const TALENT_FIELDS = [
  { name: "name", label: "Nome", required: true, placeholder: "Sono leve" },
  { name: "text", label: "O que faz", long: "plain" },
] as const;

export function TalentsCard({ data, book, onChange }: SurvivalListProps) {
  return (
    <SheetList
      label="Talentos"
      noun="talento"
      icon={IconSparkles}
      empty="Nenhum talento ainda."
      entries={data.talents}
      max={MAX_TALENTS}
      limit={`${MAX_TALENTS} talentos`}
      fields={TALENT_FIELDS}
      book={book}
      valuesOf={({ name, text }) => ({ name, text })}
      read={(typed, edited) => ({
        id: edited?.id ?? createId("talent"),
        name: named(typed.name),
        text: written(typed.text),
      })}
      onChange={(change) =>
        onChange((current) => ({ ...current, talents: change(current.talents) }))
      }
    />
  );
}

export function GearCard({ data, book, onChange }: SurvivalListProps) {
  return (
    <SheetList
      label="Equipamento"
      noun="equipamento"
      icon={IconBackpack}
      empty="Nenhum equipamento ainda."
      entries={data.gear}
      max={MAX_GEAR}
      limit={`${MAX_GEAR} equipamentos`}
      quantityRange={QUANTITY_RANGE}
      book={book}
      fields={[
        { name: "name", label: "Nome", required: true, placeholder: "Lanterna" },
        {
          name: "skill",
          label: "Ajuda em",
          options: [
            { value: "", label: "Nenhuma perícia" },
            ...SKILL_KEYS.map((skill) => ({ value: skill, label: labelOf(data, skill) })),
          ],
        },
        { name: "bonus", label: "Bônus", initial: "0", count: BONUS_RANGE },
        { name: "quantity", label: "Quantidade", initial: "1", count: QUANTITY_RANGE },
        { name: "text", label: "Descrição", long: "plain" },
      ]}
      valuesOf={({ name, skill, bonus, quantity, text }) => ({
        name,
        skill: skill ?? "",
        bonus: String(bonus),
        quantity: String(quantity),
        text,
      })}
      read={(typed, edited) => ({
        id: edited?.id ?? createId("gear"),
        name: named(typed.name),
        skill: (typed.skill || null) as SurvivalSkill | null,
        bonus: readCount(typed.bonus, 0),
        quantity: readCount(typed.quantity, 1),
        text: written(typed.text),
      })}
      detailOf={({ skill, bonus }) =>
        skill ? `${labelOf(data, skill)} · bônus +${bonus}` : undefined
      }
      onChange={(change) => onChange((current) => ({ ...current, gear: change(current.gear) }))}
    />
  );
}
