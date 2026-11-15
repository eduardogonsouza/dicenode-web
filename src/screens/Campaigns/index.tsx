import { IconPlus } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/Button";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { describeError } from "@/api/describeError";
import { formatRelative } from "@/utils/format";
import sheet from "@/styles/components.module.scss";
import type { Campaign } from "@/types/campaigns";
import { CampaignForm } from "@/components/campaigns/CampaignForm";
import { useCampaigns } from "@/hooks/campaigns/queries";
import styles from "@/styles/pages.module.scss";

function summary(campaign: Campaign) {
  const table = campaign.tabletopId
    ? campaign.tabletopUpdatedAt
      ? `mesa salva ${formatRelative(campaign.tabletopUpdatedAt)}`
      : "mesa vazia"
    : "sem mesa";
  return `${table} · mexida ${formatRelative(campaign.updatedAt)}`;
}

function caseNumber(index: number) {
  return String(index + 1).padStart(2, "0");
}

function DrawerTab({ campaign, index }: { campaign: Campaign; index: number }) {
  return (
    <Link to={`/campanhas/${campaign.id}`} className={styles.campaignsTab}>
      <span className={styles.campaignsEar}>
        <span className={styles.campaignsCaseNumber}>{caseNumber(index)}</span>
        <span className={styles.campaignsTabName}>{campaign.name}</span>
        <span className={styles.campaignsTabMeta}>{summary(campaign)}</span>
      </span>
      <span className={styles.campaignsLip} aria-hidden="true" />
    </Link>
  );
}

function NewCampaignFolder({ onDone }: { onDone: () => void }) {
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const form = formRef.current;
    form?.scrollIntoView({ block: "center", behavior: "smooth" });
    form?.querySelector("input")?.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <div className={styles.campaignsTab} data-active>
        <span className={styles.campaignsEar}>
          <span className={styles.campaignsTabName}>Nova campanha</span>
        </span>
        <span className={styles.campaignsLip} aria-hidden="true" />
      </div>
      <div className={styles.campaignsFolder}>
        <div className={sheet.sheetPaper}>
          <CampaignForm formRef={formRef} onDone={onDone} />
        </div>
      </div>
    </>
  );
}

function NewFolderTab({ onCreate }: { onCreate: () => void }) {
  return (
    <button type="button" className={styles.campaignsNewTab} onClick={onCreate}>
      <IconPlus aria-hidden="true" stroke={1.8} />
      Criar campanha
    </button>
  );
}

export function CampaignsPage() {
  const campaigns = useCampaigns();
  const [creating, setCreating] = useState(false);
  const list = campaigns.data;

  return (
    <>
      <PageHeader
        title="Campanhas"
        actions={
          list?.length !== 0 && (
            <Button tone="ink" onClick={() => setCreating(true)} disabled={creating}>
              <IconPlus aria-hidden="true" />
              Criar campanha
            </Button>
          )
        }
      />
      <div className={styles.campaignsPage}>
        {list?.length === 0 && !creating && (
          <Notice>
            A gaveta está vazia. Crie uma campanha para guardar a mesa dela e chamar os jogadores
            por convite.
          </Notice>
        )}
        {campaigns.isError && (
          <Notice tone="alert" onRetry={() => void campaigns.refetch()}>
            {describeError(campaigns.error)}
          </Notice>
        )}
        <div className={styles.campaignsWell}>
          <ol
            className={styles.campaignsDrawer}
            aria-label="Gaveta de campanhas"
            aria-busy={campaigns.isPending || undefined}
          >
            {campaigns.isPending &&
              [0, 1, 2].map((slot) => <li key={slot} className={styles.campaignsPlaceholder} />)}
            {list?.map((campaign, index) => (
              <li key={campaign.id} className={styles.campaignsDrawerItem}>
                <DrawerTab campaign={campaign} index={index} />
              </li>
            ))}
            {list && (
              <li className={styles.campaignsDrawerItem} data-open={creating || undefined}>
                {creating ? (
                  <NewCampaignFolder onDone={() => setCreating(false)} />
                ) : (
                  <NewFolderTab onCreate={() => setCreating(true)} />
                )}
              </li>
            )}
          </ol>
        </div>
      </div>
    </>
  );
}
