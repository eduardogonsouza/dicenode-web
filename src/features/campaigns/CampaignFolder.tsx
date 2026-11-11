import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { ConfirmDialog, Dialog } from "@/components/Dialog";
import { describeError } from "@/lib/api/describeError";
import { useSession } from "@/lib/session/store";
import type { Campaign } from "@/types/campaigns";
import { deleteCampaign, removeMember } from "./api";
import { CampaignForm } from "./CampaignForm";
import { InvitesSection } from "./InvitesSection";
import { MembersSection } from "./MembersSection";
import { queryKeys, useAction, useMembers } from "./queries";
import { TabletopSection } from "./TabletopSection";
import sheet from "@/styles/sheet.module.css";
import styles from "./Campaigns.module.css";
import { textButtonClass } from "@/components/TextButton";

interface FolderSectionProps {
  title: string;
  children: ReactNode;
}

function FolderSection({ title, children }: FolderSectionProps) {
  return (
    <section className={styles.section} aria-label={title}>
      <h3 className={sheet.sectionTitle}>{title}</h3>
      {children}
    </section>
  );
}

export function CampaignFolder({ campaign }: { campaign: Campaign }) {
  const navigate = useNavigate();
  const myId = useSession()?.profile.id ?? "";
  const members = useMembers(campaign.id);
  const me = members.data?.find(({ userId }) => userId === myId);
  const isMaster = me?.role === "master";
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
    <div className={styles.folder} id={`pasta-${campaign.id}`}>
      <div className={sheet.paper}>
        <div className={styles.folderHead}>
          <p className={sheet.description}>
            {campaign.description ?? <span className={sheet.muted}>Sem descrição.</span>}
          </p>
          <div className={sheet.inlineActions}>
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
        <div className={styles.sections}>
          <section className={styles.section} data-wide aria-label="Mesa">
            <TabletopSection campaign={campaign} isMaster={isMaster} />
          </section>
          <FolderSection title="Membros">
            {members.isPending && <p className={sheet.muted}>Buscando os membros…</p>}
            {members.isError && (
              <p className={sheet.error} role="alert">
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
          </FolderSection>
          {isMaster && (
            <FolderSection title="Convites">
              <InvitesSection campaignId={campaign.id} />
            </FolderSection>
          )}
        </div>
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
