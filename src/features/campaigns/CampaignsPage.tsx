import { IconPlus } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { Button } from "@/components/Button";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { describeError } from "@/lib/api/describeError";
import { formatRelative } from "@/lib/format";
import sheet from "@/components/components.module.scss";
import type { Campaign } from "@/types/campaigns";
import { CampaignFolder } from "./CampaignFolder";
import { CampaignForm } from "./CampaignForm";
import { useCampaigns } from "./queries";
import styles from "../pages.module.scss";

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

function DrawerTab({
  campaign,
  index,
  open,
}: {
  campaign: Campaign;
  index: number;
  open: boolean;
}) {
  return (
    <Link
      to={open ? "/campanhas" : `/campanhas/${campaign.id}`}
      className={styles.campaignsTab}
      aria-expanded={open}
      aria-controls={open ? `pasta-${campaign.id}` : undefined}
      preventScrollReset
    >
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
      Nova campanha
    </button>
  );
}

export function CampaignsPage() {
  const { campaignId = null, part, "*": rest = "" } = useParams();
  const campaigns = useCampaigns();
  const [creating, setCreating] = useState(false);
  const list = campaigns.data;
  const missing = campaignId !== null && list?.every(({ id }) => id !== campaignId) === true;

  return (
    <>
      <PageHeader
        title="Campanhas"
        actions={
          list?.length !== 0 && (
            <Button onClick={() => setCreating(true)} disabled={creating}>
              <IconPlus aria-hidden="true" />
              Nova campanha
            </Button>
          )
        }
      />
      <div className={styles.campaignsPage}>
        {missing && (
          <Notice tone="status">
            Essa campanha não está na sua gaveta: ela pode ter ido para a lixeira ou você saiu dela.
          </Notice>
        )}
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
            {list?.map((campaign, index) => {
              const open = campaign.id === campaignId;
              return (
                <li
                  key={campaign.id}
                  className={styles.campaignsDrawerItem}
                  data-open={open || undefined}
                >
                  <DrawerTab campaign={campaign} index={index} open={open} />
                  {open && <CampaignFolder campaign={campaign} requestedPart={part} rest={rest} />}
                </li>
              );
            })}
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
