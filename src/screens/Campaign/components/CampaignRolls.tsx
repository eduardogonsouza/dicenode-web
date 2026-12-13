import { useState } from "react";
import { AgentFilter, RollList } from "@/components/RollHistory";
import { useMembers } from "@/hooks/campaigns/queries";
import { useCampaignRolls } from "@/hooks/characters/rolls";
import sheet from "@/styles/components.module.scss";
import styles from "@/styles/pages.module.scss";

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
      className={`${sheet.sheetPaper} max-md:p-5 ${styles.campaignHomeCard} ${styles.campaignHomeWide}`}
      aria-labelledby="rolagens"
    >
      <h2 id="rolagens" className={styles.campaignHomeCardTitle}>
        Rolagens
      </h2>
      <AgentFilter rolls={all} hidden={hidden} onToggle={toggleAgent} />
      <div className={styles.campaignHomeRolls}>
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
