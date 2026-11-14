import type { ReactNode } from "react";
import { AgentCards } from "@/features/characters/AgentCard";
import { useCampaignCharacters } from "@/features/characters/queries";
import { describeError } from "@/lib/api/describeError";
import type { Campaign } from "@/types/campaigns";
import sheet from "@/components/components.module.scss";
import styles from "../../pages.module.scss";

export function GroupPart({ campaign, after }: { campaign: Campaign; after?: ReactNode }) {
  const characters = useCampaignCharacters(campaign.id);
  const records = characters.data ?? [];

  return (
    <div className={styles.campaignsPartBody}>
      <section aria-label="Agentes">
        <h3 className={sheet.sheetSectionTitle}>Agentes</h3>
        {characters.isPending && <p className={sheet.sheetMuted}>Buscando os agentes…</p>}
        {characters.isError && (
          <p className={sheet.sheetError} role="alert">
            {describeError(characters.error)}
          </p>
        )}
        {characters.isSuccess && records.length === 0 && (
          <p className={sheet.sheetMuted}>Nenhum agente nesta campanha ainda.</p>
        )}
        <AgentCards records={records} />
      </section>
      {after}
    </div>
  );
}
