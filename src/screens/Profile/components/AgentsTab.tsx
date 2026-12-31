import { BrowseCard, BrowseCards, type BrowseFact } from "@/components/BrowseCard";
import { IconUsers } from "@tabler/icons-react";
import { EmptyState } from "@/components/EmptyState";
import type { UserProfile } from "@/types/profile";
import { agentSummary } from "@/utils/characters/agentSummary";
import { FANTASY_SYSTEM, isOrdem } from "@/utils/systems/systems";
import { normalizeCharacter } from "@/utils/characters/normalize";
import { EditLink } from "./EditLink";

type ProfileAgent = NonNullable<UserProfile["agents"]>[number];

function agentFacts({ system, data }: ProfileAgent): BrowseFact[] {
  if (!isOrdem(system)) {
    const label = system === FANTASY_SYSTEM ? "Classe" : "Sistema";
    return [{ label, value: agentSummary({ system, data }) }];
  }
  const { klass, progression } = normalizeCharacter(data).data;
  return [
    { label: "Classe", value: klass?.label ?? "Sem classe", dim: !klass },
    { label: "NEX", value: `${progression.nex}%` },
  ];
}

interface AgentGroupProps {
  title: string;
  agents: ProfileAgent[];
  linked: (agent: ProfileAgent) => boolean;
}

function AgentGroup({ title, agents, linked }: AgentGroupProps) {
  if (agents.length === 0) return null;
  return (
    <section className="mb-2">
      <h2 className="mb-2 [font:600_var(--text-sm)/1.3_var(--font-sans)]">{title}</h2>
      <BrowseCards view="list">
        {agents.map((agent) => {
          const open = linked(agent);
          return (
            <li key={agent.id}>
              <BrowseCard
                to={open ? `/fichas/${agent.id}` : undefined}
                openLabel={open ? "Abrir ficha" : undefined}
                view="list"
                name={agent.name}
                imageUrl={agent.imageUrl}
                facts={agentFacts(agent)}
                gridFacts={[]}
              />
            </li>
          );
        })}
      </BrowseCards>
    </section>
  );
}

export function AgentsTab({ profile }: { profile: UserProfile }) {
  const { agents = [], campaigns = [], relation } = profile;
  const sharedCampaigns = new Set(campaigns.filter(({ shared }) => shared).map(({ id }) => id));
  const linked = ({ campaignId }: ProfileAgent) =>
    relation === "self" || (campaignId !== null && sharedCampaigns.has(campaignId));
  if (agents.length === 0) {
    return <EmptyState bare icon={IconUsers} title="Nenhum agente para mostrar" />;
  }
  return (
    <>
      {relation === "self" && (
        <div className="flex justify-end">
          <EditLink section="vitrine" label="Escolher a vitrine" />
        </div>
      )}
      <AgentGroup
        title="Vitrine"
        agents={agents.filter(({ showcased }) => showcased)}
        linked={linked}
      />
      <AgentGroup
        title={relation === "self" ? "Nas minhas campanhas" : "Nas campanhas em comum"}
        agents={agents.filter(({ showcased }) => !showcased)}
        linked={linked}
      />
    </>
  );
}
