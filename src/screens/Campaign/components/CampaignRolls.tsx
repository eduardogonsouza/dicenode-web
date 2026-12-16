import { useState } from "react";
import { AgentFilter, RollList } from "@/components/RollHistory";
import { useMembers } from "@/hooks/campaigns/queries";
import { useCampaignRolls } from "@/hooks/characters/rolls";
import { HOME_CARD, HOME_CARD_TITLE } from "@/screens/Campaign/campaignClasses";

const ROLLS_CARD = `${HOME_CARD} col-span-full`;

const ROLLS = "max-h-[420px] overflow-auto border-t border-solid border-line";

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
    <section className={ROLLS_CARD} aria-labelledby="rolagens">
      <h2 id="rolagens" className={HOME_CARD_TITLE}>
        Rolagens
      </h2>
      <AgentFilter rolls={all} hidden={hidden} onToggle={toggleAgent} />
      <div className={ROLLS}>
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
