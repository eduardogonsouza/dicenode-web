import { PageHeader } from "@/components/PageHeader";
import { describeError } from "@/lib/api/describeError";
import { useSession } from "@/lib/session/store";
import { useCampaignRoute } from "./CampaignPage";
import { InvitesSection } from "./InvitesSection";
import { MembersSection } from "./MembersSection";
import { useMembers } from "./queries";
import { SheetSection } from "./SheetSection";
import sheet from "@/components/components.module.scss";
import styles from "../pages.module.scss";

export function MembersPage() {
  const { campaign, fallback } = useCampaignRoute();
  const members = useMembers(campaign?.id ?? "");
  const myId = useSession()?.profile.id ?? "";
  if (!campaign) return fallback;
  const isMaster = campaign.role === "master";

  return (
    <>
      <PageHeader title="Membros" hint={campaign.name} />
      <div className={`${sheet.sheetPaper} ${styles.campaignsSheet}`}>
        <SheetSection title="Membros">
          {members.isPending && <p className={sheet.sheetMuted}>Buscando os membros…</p>}
          {members.isError && (
            <p className={sheet.sheetError} role="alert">
              {describeError(members.error)}
            </p>
          )}
          {members.data && (
            <MembersSection
              campaignId={campaign.id}
              members={members.data}
              myId={myId}
              isMaster={isMaster}
            />
          )}
        </SheetSection>
        {isMaster && (
          <SheetSection title="Convites">
            <InvitesSection campaignId={campaign.id} />
          </SheetSection>
        )}
      </div>
    </>
  );
}
