import { useState } from "react";
import { AgentFilter, RollList } from "@/components/RollHistory";
import { useMembers } from "@/hooks/campaigns/queries";
import { useCampaignRolls } from "@/hooks/characters/rolls";

export function CampaignRolls({ campaignId }: { campaignId: string }) {
  const rolls = useCampaignRolls(campaignId, true);
  const members = useMembers(campaignId);
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const all = rolls.data ?? [];

  const toggleAgent = (id: string) =>
    setHidden((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <section
      className="grid p-4 text-text bg-surface border border-line rounded-lg gap-3 col-span-full"
      aria-labelledby="rolagens"
    >
      <h2 id="rolagens" className="m-0 [font:700_var(--text-xl)/1.25_var(--font-sans)]">
        Rolagens
      </h2>
      <AgentFilter rolls={all} hidden={hidden} onToggle={toggleAgent} />
      <div className="max-h-[420px] overflow-auto border-t border-solid border-line">
        <RollList
          rolls={all.filter((roll) => !hidden.has(roll.characterId))}
          loading={rolls.isPending}
          failed={rolls.isError}
          showsAgent
          names={new Map((members.data ?? []).map((member) => [member.userId, member.displayName]))}
          emptyText="Nenhuma rolagem nesta campanha ainda. As rolagens das fichas dos jogadores aparecem aqui."
        />
      </div>
    </section>
  );
}
