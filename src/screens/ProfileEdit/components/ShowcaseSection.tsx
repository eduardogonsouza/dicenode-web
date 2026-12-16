import { Button } from "@/components/Button";
import { SearchPick } from "@/components/SearchPick";
import { Tags } from "@/components/Tags";
import { useCharacters } from "@/hooks/characters/queries";
import type { SectionProps } from "@/utils/profile/sections";
import { useSession } from "@/utils/session/store";
import { SectionCard } from "./SectionCard";
import { VisibilityPick } from "@/components/VisibilityPick";
import { PANEL_MUTED } from "@/components/panelClasses";
import { PROFILE_LABEL } from "@/components/profileClasses";

const MAX_SHOWCASE = 3;

export function ShowcaseSection({ profile, value, onChange, onSaved }: SectionProps<"showcase">) {
  const myId = useSession()?.profile.id;
  const mine = (useCharacters().data ?? []).filter((agent) => agent.ownerId === myId);
  const { characterIds } = value;
  const full = characterIds.length >= MAX_SHOWCASE;
  const chosen = mine.filter((agent) => characterIds.includes(agent.id));
  return (
    <SectionCard
      section="showcase"
      title="Vitrine de agentes"
      meta={<VisibilityPick field="showcase" profile={profile} />}
      body={value}
      onSaved={onSaved}
    >
      <div>
        <span className={PROFILE_LABEL}>
          Na vitrine · {characterIds.length} de {MAX_SHOWCASE}
        </span>
        <Tags
          label="Agentes na vitrine"
          items={chosen.map((agent) => ({
            label: agent.name,
            onRemove: () =>
              onChange({ characterIds: characterIds.filter((id) => id !== agent.id) }),
          }))}
        />
      </div>
      <SearchPick
        label="Buscar entre os seus agentes"
        placeholder="Buscar agente…"
        items={mine.filter((agent) => !characterIds.includes(agent.id))}
        keys={["name"]}
        idOf={(agent) => agent.id}
        nameOf={(agent) => agent.name}
        empty="Nenhum agente seu para pôr na vitrine."
        reading={(agent) => (
          <>
            <Button
              tone="primary"
              disabled={full}
              onClick={() => onChange({ characterIds: [...characterIds, agent.id] })}
            >
              Pôr na vitrine
            </Button>
            {full && <p className={PANEL_MUTED}>A vitrine já tem {MAX_SHOWCASE} agentes.</p>}
          </>
        )}
      />
    </SectionCard>
  );
}
