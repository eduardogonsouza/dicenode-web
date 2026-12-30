import { IconArrowNarrowRight, IconSword } from "@tabler/icons-react";
import { toast } from "sonner";
import { InlineEditor } from "@/components/Card";
import { CreateForm } from "@/components/CreateForm";
import { useAssetUrl } from "@/components/ImageField";
import { attackChanges } from "@/utils/characters/sheet";
import { boostVariants, EVERY_ATTACK, toEffect } from "@/utils/characters/sheetForms";
import { effortUnit, type ResourceUse } from "@/utils/characters/spending";
import {
  effectText,
  hasEffect,
  readBoostDamage,
  type WeaponEffect,
} from "@/utils/characters/weaponBoost";
import { skills } from "@/utils/ordem/skills";
import type { AttackBoost, CharacterData, CreatedValues, SheetAttack } from "@/types/character";

export interface PendingBoost {
  use: ResourceUse;
  effect: WeaponEffect | null;
}

interface WeaponBoostFormProps {
  data: CharacterData;
  pending: PendingBoost;
  onUse: (use: ResourceUse) => void;
  onClose: () => void;
}

interface AttackChoiceProps {
  data: CharacterData;
  attack: SheetAttack;
  boost: AttackBoost;
  title: string;
  onPick: () => void;
}

function AttackChoice({ data, attack, boost, title, onPick }: AttackChoiceProps) {
  const imageUrl = useAssetUrl(attack.imageAssetId);
  const skill = skills.find((entry) => entry.key === attack.skill)?.label;
  const changes = attackChanges(data, attack, boost);
  const unchanged = attack.boosts?.some(({ name }) => name === boost.name)
    ? "Já está com este efeito"
    : "Nada muda neste ataque";
  const spoken =
    changes.map(({ label, before, after }) => `${label} de ${before} para ${after}`).join(", ") ||
    unchanged;
  return (
    <li className="@container/choice">
      <button
        type="button"
        className="flex flex-wrap items-center gap-y-2.5 gap-x-3 w-full min-h-17 py-2.5 px-3 text-left text-text bg-bg border border-line-strong rounded-md [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] hover:bg-[#000] hover:border-muted focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
        aria-label={`${title} em ${attack.name}: ${spoken}`}
        onClick={onPick}
      >
        <span className="grid flex-none place-items-center size-11 overflow-hidden bg-raised rounded-sm">
          {imageUrl ? (
            <img className="size-full object-cover" src={imageUrl} alt="" />
          ) : (
            <IconSword className="size-[22px]" aria-hidden="true" />
          )}
        </span>
        <span className="flex-1 min-w-0 wrap-anywhere">
          <span className="block [font:700_var(--text-control)/1.3_var(--font-sans)]">
            {attack.name}
          </span>
          {skill && (
            <span className="block [font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted">
              {skill}
            </span>
          )}
        </span>
        <span className="grid gap-1.5 basis-full @min-[400px]/choice:basis-auto">
          {changes.map(({ label, before, after }) => (
            <span
              key={label}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1"
            >
              <span className="[font:600_var(--text-xs)/1.35_var(--font-sans)] text-muted">
                {label}
              </span>
              <span className="inline-flex items-center gap-1.5 [font:400_var(--text-lg)/1_var(--font-stencil)]">
                <span className="text-muted">{before}</span>
                <IconArrowNarrowRight className="flex-none size-4 text-muted" aria-hidden="true" />
                {after}
              </span>
            </span>
          ))}
          {changes.length === 0 && (
            <span className="[font:600_var(--text-xs)/1.35_var(--font-sans)] text-muted">
              {unchanged}
            </span>
          )}
        </span>
      </button>
    </li>
  );
}

export function WeaponBoostForm({
  data,
  pending: { use, effect },
  onUse,
  onClose,
}: WeaponBoostFormProps) {
  const title = `${use.cost > 0 ? "Usar" : "Aplicar"} ${use.title}`;
  const applyTo = (attackIds: readonly string[], chosen: WeaponEffect) =>
    onUse({
      ...use,
      bonus: 0,
      note: use.bonus > 0 ? "" : use.note,
      ...(hasEffect(chosen)
        ? { target: { attackIds, boost: { name: use.title, ...chosen } } }
        : {}),
    });

  if (effect) {
    const price = use.cost > 0 ? `Gasta ${use.cost} ${effortUnit(data)}. ` : "";
    return (
      <InlineEditor title={title} closeLabel="Cancelar" onCancel={onClose}>
        <p className="m-0 [font:400_var(--text-md)/1.5_var(--font-sans)] text-muted">
          {price}Escolha a arma que recebe {effectText(effect)}.
        </p>
        <ul className="m-0 p-0 list-none grid grid-cols-1 gap-2" aria-label="Escolha a arma">
          {data.attacks.map((attack) => (
            <AttackChoice
              key={attack.id}
              data={data}
              attack={attack}
              boost={{ name: use.title, ...effect }}
              title={title}
              onPick={() => {
                applyTo([attack.id], effect);
                onClose();
              }}
            />
          ))}
        </ul>
      </InlineEditor>
    );
  }

  const applyTyped = (values: CreatedValues) => {
    const chosen = toEffect(values);
    if (chosen.damage && !readBoostDamage(chosen.damage)) {
      toast.error("Não entendi o dano. Escreva algo como 1d6 ou 5.");
      return false;
    }
    const attackIds = data.attacks
      .map(({ id }) => id)
      .filter((id) => values.attackId === EVERY_ATTACK || values.attackId === id);
    applyTo(attackIds, chosen);
    return true;
  };
  return (
    <CreateForm
      title={title}
      variants={boostVariants(data.attacks)}
      saveLabel="Aplicar na arma"
      onSave={applyTyped}
      onClose={onClose}
    />
  );
}
