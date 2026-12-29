import { Button } from "@/components/Button";
import { SearchPick } from "@/components/SearchPick";
import { Tags } from "@/components/Tags";
import { useCharacters } from "@/hooks/characters/queries";
import type { SectionProps } from "@/utils/profile/sections";
import { useSession } from "@/utils/session/store";
import { SectionForm } from "./SectionForm";
import { VisibilityPick } from "@/components/VisibilityPick";
import { PanelNote } from "@/components/PanelText";
import { ProfileLabel } from "@/components/ProfileParts";

const MAX_SHOWCASE = 3;

export function ShowcaseSection({
  profile,
  value,
  onChange,
  onSaved,
  onCancel,
}: SectionProps<"showcase">) {
  const myId = useSession()?.profile.id;
  const mine = (useCharacters().data ?? []).filter((agent) => agent.ownerId === myId);
  const { characterIds } = value;
  const full = characterIds.length >= MAX_SHOWCASE;
  const chosen = mine.filter((agent) => characterIds.includes(agent.id));
  return (
    <SectionForm
      section="showcase"
      title="Vitrine de agentes"
      meta={<VisibilityPick field="showcase" profile={profile} />}
      body={value}
      onSaved={onSaved}
      onCancel={onCancel}
    >
      <div>
        <ProfileLabel>
          Na vitrine · {characterIds.length} de {MAX_SHOWCASE}
        </ProfileLabel>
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
            {full && <PanelNote>A vitrine já tem {MAX_SHOWCASE} agentes.</PanelNote>}
          </>
        )}
      />
    </SectionForm>
  );
}
