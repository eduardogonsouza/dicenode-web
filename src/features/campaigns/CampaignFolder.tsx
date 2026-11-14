import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { ConfirmDialog, Dialog } from "@/components/Dialog";
import { textButtonClass } from "@/components/TextButton";
import { AssetScope } from "@/features/archive/assetScope";
import { describeError } from "@/lib/api/describeError";
import { useSession } from "@/lib/session/store";
import type { Campaign } from "@/types/campaigns";
import { deleteCampaign, removeMember } from "./api";
import { CampaignForm } from "./CampaignForm";
import { partPath, partsFor, resolvePart, type FolderPart } from "./folderParts";
import { InvitesSection } from "./InvitesSection";
import { MembersSection } from "./MembersSection";
import { BestiaryPart } from "./parts/BestiaryPart";
import { GroupPart } from "./parts/GroupPart";
import { HomebrewPart } from "./parts/HomebrewPart";
import { MyAgentPart } from "./parts/MyAgentPart";
import { queryKeys, useAction, useMembers } from "./queries";
import { TabletopSection } from "./TabletopSection";
import sheet from "@/components/components.module.scss";
import styles from "../pages.module.scss";

interface FolderSectionProps {
  title: string;
  children: ReactNode;
}

export function FolderSection({ title, children }: FolderSectionProps) {
  return (
    <section className={styles.campaignsSection} aria-label={title}>
      <h3 className={sheet.sheetSectionTitle}>{title}</h3>
      {children}
    </section>
  );
}

interface MembersBlockProps {
  campaignId: string;
  members: ReturnType<typeof useMembers>;
  myId: string;
  isMaster: boolean;
}

function MembersBlock({ campaignId, members, myId, isMaster }: MembersBlockProps) {
  return (
    <FolderSection title="Membros">
      {members.isPending && <p className={sheet.sheetMuted}>Buscando os membros…</p>}
      {members.isError && (
        <p className={sheet.sheetError} role="alert">
          {describeError(members.error)}
        </p>
      )}
      {members.data && (
        <MembersSection
          campaignId={campaignId}
          members={members.data}
          myId={myId}
          isMaster={isMaster}
        />
      )}
    </FolderSection>
  );
}

interface PartContentProps {
  part: FolderPart;
  campaign: Campaign;
  rest: string;
  members: ReturnType<typeof useMembers>;
  myId: string;
}

function PartContent({ part, campaign, rest, members, myId }: PartContentProps) {
  const isMaster = campaign.role === "master";
  const membersBlock = (
    <MembersBlock campaignId={campaign.id} members={members} myId={myId} isMaster={isMaster} />
  );
  switch (part) {
    case "mesa":
      return <TabletopSection campaign={campaign} isMaster={isMaster} />;
    case "meu-agente":
      return <MyAgentPart campaign={campaign} />;
    case "grupo":
      return <GroupPart campaign={campaign} after={membersBlock} />;
    case "agentes":
      return <GroupPart campaign={campaign} />;
    case "bestiario":
      return <BestiaryPart campaign={campaign} rest={rest} />;
    case "homebrew":
      return <HomebrewPart campaign={campaign} />;
    case "membros":
      return (
        <div className={styles.campaignsSections}>
          {membersBlock}
          {isMaster && (
            <FolderSection title="Convites">
              <InvitesSection campaignId={campaign.id} />
            </FolderSection>
          )}
        </div>
      );
  }
}

interface CampaignFolderProps {
  campaign: Campaign;
  requestedPart: string | undefined;
  rest: string;
}

export function CampaignFolder({ campaign, requestedPart, rest }: CampaignFolderProps) {
  const navigate = useNavigate();
  const myId = useSession()?.profile.id ?? "";
  const members = useMembers(campaign.id);
  const me = members.data?.find(({ userId }) => userId === myId);
  const isMaster = campaign.role === "master";
  const part = resolvePart(isMaster, requestedPart);
  const [editing, setEditing] = useState(false);
  const [leaving, setLeaving] = useState<"trash" | "leave" | null>(null);
  const close = () => void navigate("/campanhas");
  const trash = useAction(
    () => deleteCampaign(campaign.id),
    [queryKeys.campaigns, queryKeys.trashedCampaigns],
  );
  const leave = useAction(() => removeMember(campaign.id, myId), [queryKeys.campaigns]);
  const action = leaving === "trash" ? trash : leave;

  return (
    <div className={styles.campaignsFolder} id={`pasta-${campaign.id}`}>
      <nav className={styles.campaignsParts} aria-label={`Partes de ${campaign.name}`}>
        {partsFor(isMaster).map((tab) => (
          <Link
            key={tab.part}
            to={partPath(campaign.id, tab.part)}
            className={styles.campaignsPart}
            aria-current={tab.part === part ? "page" : undefined}
            preventScrollReset
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      <div className={sheet.sheetPaper}>
        <div className={styles.campaignsFolderHead}>
          <p className={sheet.sheetDescription}>
            {campaign.description ?? <span className={sheet.sheetMuted}>Sem descrição.</span>}
          </p>
          <div className={sheet.sheetInlineActions}>
            {isMaster && (
              <>
                <button
                  type="button"
                  className={textButtonClass()}
                  onClick={() => setEditing(true)}
                >
                  Editar
                </button>
                <button
                  type="button"
                  className={textButtonClass()}
                  onClick={() => setLeaving("trash")}
                >
                  Mover campanha para a lixeira
                </button>
              </>
            )}
            {me && !me.creator && (
              <button
                type="button"
                className={textButtonClass()}
                onClick={() => setLeaving("leave")}
              >
                Sair da campanha
              </button>
            )}
          </div>
        </div>
        <AssetScope campaignId={campaign.id}>
          <PartContent part={part} campaign={campaign} rest={rest} members={members} myId={myId} />
        </AssetScope>
      </div>
      <Dialog open={editing} onOpenChange={setEditing} title="Editar campanha">
        <CampaignForm campaign={campaign} onDone={() => setEditing(false)} />
      </Dialog>
      <ConfirmDialog
        open={leaving !== null}
        onOpenChange={(open) => !open && setLeaving(null)}
        title={leaving === "trash" ? "Mover a campanha para a lixeira?" : "Sair da campanha?"}
        description={
          leaving === "trash"
            ? "A campanha some da gaveta de todos os membros e fica na lixeira, de onde dá para restaurar."
            : "Você deixa de ver esta campanha. Para voltar, vai precisar de um novo convite."
        }
        confirmLabel={leaving === "trash" ? "Mover para a lixeira" : "Sair"}
        pending={action.isPending}
        error={action.isError ? describeError(action.error) : null}
        onConfirm={() => action.mutate(undefined, { onSuccess: close })}
      />
    </div>
  );
}
