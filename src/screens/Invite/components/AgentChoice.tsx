import { IconCheck, IconClock, IconIdBadge2, IconPlus, type Icon } from "@tabler/icons-react";
import type { CharacterRecord } from "@/types/character";
import { normalizeCharacter } from "@/utils/characters/normalize";

export type InviteChoice =
  { kind: "new" } | { kind: "agent"; characterId: string } | { kind: "later" };

interface AgentChoiceProps {
  agents: readonly CharacterRecord[];
  value: InviteChoice;
  disabled: boolean;
  onChange: (choice: InviteChoice) => void;
}

interface OptionProps {
  title: string;
  detail: string;
  icon: Icon;
  checked: boolean;
  onPick: () => void;
}

function agentDetail({ data }: CharacterRecord) {
  const sheet = normalizeCharacter(data).data;
  return `${sheet.klass?.label ?? "Sem classe"} · NEX ${sheet.progression.nex}%`;
}

function Option({ title, detail, icon: OptionIcon, checked, onPick }: OptionProps) {
  return (
    <label className="group relative flex items-center gap-3.5 px-3.5 py-3 md:px-4 md:py-3.5 border rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] not-has-checked:not-hover:bg-surface not-has-checked:not-hover:border-line-strong not-has-checked:hover:bg-hover-raised not-has-checked:hover:border-muted has-checked:bg-brand-soft has-checked:border-brand has-checked:shadow-[inset_0_0_0_1px_var(--brand)] has-focus-visible:[outline:2px_solid_var(--brand)] has-focus-visible:outline-offset-2">
      <input
        type="radio"
        name="agente"
        className="absolute inset-0 size-full m-0 opacity-0 cursor-pointer"
        checked={checked}
        onChange={onPick}
      />
      <span
        className="grid flex-none place-items-center size-11 bg-raised rounded-sm group-has-checked:bg-brand group-has-checked:text-on-brand [&_svg]:size-5.5"
        aria-hidden="true"
      >
        {checked ? <IconCheck /> : <OptionIcon />}
      </span>
      <span className="grid gap-0.5 flex-1 min-w-0">
        <strong className="[font:600_var(--text-control)/1.35_var(--font-sans)] wrap-anywhere">
          {title}
        </strong>
        <span className="[font:400_var(--text-sm)/1.35_var(--font-sans)] text-muted">{detail}</span>
      </span>
    </label>
  );
}

export function AgentChoice({ agents, value, disabled, onChange }: AgentChoiceProps) {
  return (
    <fieldset className="grid gap-2.5 min-w-0 mt-1 mb-0 mx-0 p-0 border-0" disabled={disabled}>
      <legend className="p-0 mb-2 [font:600_var(--text-xs)/1.35_var(--font-sans)]">
        Com quem você entra?
      </legend>
      <Option
        title="Criar um agente"
        detail="Uns 5 minutos, com a ficha pronta no fim"
        icon={IconPlus}
        checked={value.kind === "new"}
        onPick={() => onChange({ kind: "new" })}
      />
      {agents.map((agent) => (
        <Option
          key={agent.id}
          title={agent.name}
          detail={`${agentDetail(agent)} · já está na sua conta`}
          icon={IconIdBadge2}
          checked={value.kind === "agent" && value.characterId === agent.id}
          onPick={() => onChange({ kind: "agent", characterId: agent.id })}
        />
      ))}
      <Option
        title="Decido depois"
        detail="Você entra no grupo sem agente"
        icon={IconClock}
        checked={value.kind === "later"}
        onPick={() => onChange({ kind: "later" })}
      />
    </fieldset>
  );
}
