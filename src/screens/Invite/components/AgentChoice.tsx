import { IconClock, IconIdBadge2, IconPlus, type Icon } from "@tabler/icons-react";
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
    <label className="flex items-center gap-3 min-h-16 py-2.5 px-3 bg-transparent border border-solid border-line-strong rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] not-has-checked:hover:bg-hover has-checked:bg-brand-soft has-checked:border-brand has-focus-visible:[outline:2px_solid_var(--brand)] has-focus-visible:outline-offset-2">
      <input
        type="radio"
        name="agente"
        className="flex-none size-4.5 m-0 accent-brand"
        checked={checked}
        onChange={onPick}
      />
      <span className="grid gap-0.5 flex-1 min-w-0">
        <span className="[font:700_var(--text-control)/1.3_var(--font-sans)] wrap-anywhere">
          {title}
        </span>
        <span className="[font:400_var(--text-sm)/1.4_var(--font-sans)] text-muted">{detail}</span>
      </span>
      <OptionIcon className="flex-none size-5 text-muted" aria-hidden="true" />
    </label>
  );
}

export function AgentChoice({ agents, value, disabled, onChange }: AgentChoiceProps) {
  return (
    <fieldset className="grid gap-2 min-w-0 m-0 p-0 border-0" disabled={disabled}>
      <legend className="p-0 mb-2 [font:700_var(--text-lg)/1.3_var(--font-sans)]">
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
