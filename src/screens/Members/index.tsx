import { PageHeader } from "@/components/PageHeader";
import { describeError } from "@/api/describeError";
import { useSession } from "@/utils/session/store";
import { useCampaignRoute } from "@/screens/Campaign";
import { InvitesSection } from "./components/InvitesSection";
import { MembersSection } from "./components/MembersSection";
import { useMembers } from "@/hooks/campaigns/queries";
import { SheetSection } from "@/components/campaigns/SheetSection";
import sheet from "@/styles/components.module.scss";
import styles from "@/styles/pages.module.scss";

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
