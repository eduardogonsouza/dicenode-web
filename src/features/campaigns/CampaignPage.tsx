import { IconUserPlus } from "@tabler/icons-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { ConfirmDialog, Dialog } from "@/components/Dialog";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { textButtonClass } from "@/components/TextButton";
import { AssetScope } from "@/features/archive/assetScope";
import { Portrait } from "@/features/archive/Portrait";
import { useAssetUrls } from "@/features/archive/queries";
import { normalizeCharacter } from "@/features/character/normalize";
import { useCampaignCharacters } from "@/features/characters/queries";
import { describeError } from "@/lib/api/describeError";
import { useSession } from "@/lib/session/store";
import type { Campaign } from "@/types/campaigns";
import { deleteCampaign, removeMember } from "./api";
import { CampaignForm } from "./CampaignForm";
import { queryKeys, useAction, useCampaign, useMembers } from "./queries";
import { SheetSection } from "./SheetSection";
import { TabletopSection } from "./TabletopSection";
import sheet from "@/components/components.module.scss";
import archive from "@/features/archive/archive.module.scss";
import styles from "../pages.module.scss";

function CampaignActions({ campaign }: { campaign: Campaign }) {
  const navigate = useNavigate();
  const myId = useSession()?.profile.id ?? "";
  const me = useMembers(campaign.id).data?.find(({ userId }) => userId === myId);
  const isMaster = campaign.role === "master";
  const [editing, setEditing] = useState(false);
  const [leaving, setLeaving] = useState<"trash" | "leave" | null>(null);
  const trash = useAction(
    () => deleteCampaign(campaign.id),
    [queryKeys.campaigns, queryKeys.trashedCampaigns],
  );
  const leave = useAction(() => removeMember(campaign.id, myId), [queryKeys.campaigns]);
  const action = leaving === "trash" ? trash : leave;

  return (
    <>
      {isMaster && (
        <>
          <Button onClick={() => setEditing(true)}>Editar</Button>
          <Button onClick={() => setLeaving("trash")}>Mover para a lixeira</Button>
        </>
      )}
      {me && !me.creator && <Button onClick={() => setLeaving("leave")}>Sair da campanha</Button>}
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
        onConfirm={() => action.mutate(undefined, { onSuccess: () => void navigate("/campanhas") })}
      />
    </>
  );
}

function GroupPortraits({ campaign }: { campaign: Campaign }) {
  const characters = useCampaignCharacters(campaign.id);
  const records = characters.data ?? [];
  const urls = useAssetUrls(records.map((record) => record.imageAssetId));

  return (
    <SheetSection title="Grupo">
      {characters.isError && (
        <p className={sheet.sheetError} role="alert">
          {describeError(characters.error)}
        </p>
      )}
      {characters.isSuccess && records.length === 0 && (
        <p className={sheet.sheetMuted}>Nenhum agente nesta campanha ainda.</p>
      )}
      <ul className={styles.campaignsGroup}>
        {records.map((record) => (
          <li key={record.id}>
            <Link to={`/fichas/${record.id}`} className={archive.archivePin}>
              <Portrait
                name={record.name}
                url={record.imageAssetId ? urls.get(record.imageAssetId) : undefined}
                element={null}
                size="wall"
              />
              <span className={archive.archivePinName}>{record.name}</span>
              <span className={archive.archivePinMeta}>
                NEX {normalizeCharacter(record.data).data.progression.nex}%
              </span>
            </Link>
          </li>
        ))}
        {campaign.role === "master" && (
          <li className={styles.campaignsGroupInvite}>
            <Link to={`/campanhas/${campaign.id}/membros`} className={textButtonClass()}>
              <IconUserPlus aria-hidden="true" />
              Convidar
            </Link>
          </li>
        )}
      </ul>
    </SheetSection>
  );
}

function CampaignMissing() {
  return (
    <Notice
      tone="status"
      actions={
        <Link to="/campanhas" className={buttonClass("plain")}>
          Todas as campanhas
        </Link>
      }
    >
      Essa campanha não está na sua gaveta: ela pode ter ido para a lixeira ou você saiu dela.
    </Notice>
  );
}

export function useCampaignRoute() {
  const { campaignId = "" } = useParams();
  const { campaign, query } = useCampaign(campaignId);
  const fallback = query.isPending ? (
    <Notice tone="status">Abrindo a campanha…</Notice>
  ) : query.isError ? (
    <Notice tone="alert" onRetry={() => void query.refetch()}>
      {describeError(query.error)}
    </Notice>
  ) : (
    <CampaignMissing />
  );
  return { campaign, fallback };
}

export function CampaignPage() {
  const { campaign, fallback } = useCampaignRoute();
  if (!campaign) return fallback;

  return (
    <>
      <PageHeader
        title={campaign.name}
        hint={campaign.description}
        actions={<CampaignActions campaign={campaign} />}
      />
      <AssetScope campaignId={campaign.id}>
        <div className={`${sheet.sheetPaper} ${styles.campaignsSheet}`}>
          <SheetSection title="Mesa">
            <TabletopSection campaign={campaign} isMaster={campaign.role === "master"} />
          </SheetSection>
          <GroupPortraits campaign={campaign} />
        </div>
      </AssetScope>
    </>
  );
}
