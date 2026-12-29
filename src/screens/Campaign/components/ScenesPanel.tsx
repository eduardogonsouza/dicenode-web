import { IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { describeError } from "@/api/describeError";
import { Button, buttonClass } from "@/components/Button";
import { CampaignPanel } from "@/components/CampaignPanel";
import { Notice } from "@/components/Notice";
import { PanelError, PanelNote } from "@/components/PanelText";
import { ScenePreview } from "@/components/ScenePreview";
import { useCampaignScenes } from "@/hooks/campaigns/useCampaignScenes";
import { useCreateTable } from "@/hooks/campaigns/useCreateTable";
import { SCENE_PARAM } from "@/utils/campaigns/scope";
import type { Campaign } from "@/types/campaigns";

const FIRST_SCENES = 6;
const FIRST_SCENE = "Montar a primeira cena";

function FirstScene({ campaign }: { campaign: Campaign }) {
  const navigate = useNavigate();
  const { create, error } = useCreateTable(campaign);
  return (
    <div className="grid justify-items-start gap-3">
      <PanelNote>As cenas da mesa aparecem aqui, prontas para abrir.</PanelNote>
      {campaign.tabletopId ? (
        <Link to={`/mesa/${campaign.tabletopId}`} className={buttonClass("secondary", "min-h-11")}>
          <IconPlus aria-hidden="true" />
          {FIRST_SCENE}
        </Link>
      ) : (
        <Button
          className="min-h-11"
          disabled={create.isPending}
          onClick={() =>
            create.mutate(undefined, { onSuccess: ({ id }) => void navigate(`/mesa/${id}`) })
          }
        >
          <IconPlus aria-hidden="true" />
          {create.isPending ? "Criando a mesa…" : FIRST_SCENE}
        </Button>
      )}
      {error && <PanelError role="alert">{error}</PanelError>}
    </div>
  );
}

export default function ScenesPanel({ campaign }: { campaign: Campaign }) {
  const { tabletopId } = campaign;
  const { query, document, scenes, activeSceneId } = useCampaignScenes(tabletopId);
  const [showsAll, setShowsAll] = useState(false);
  const ordered = scenes.toSorted(
    (left, right) => Number(right.id === activeSceneId) - Number(left.id === activeSceneId),
  );
  const shown = showsAll ? ordered : ordered.slice(0, FIRST_SCENES);

  return (
    <CampaignPanel
      title="Cenas"
      action={
        scenes.length > 0 && (
          <Link
            to={`/mesa/${tabletopId}`}
            className={buttonClass(
              "secondary",
              "min-h-8 pointer-coarse:min-h-11 px-3 text-[length:var(--text-sm)] rounded-sm",
            )}
          >
            <IconPlus aria-hidden="true" />
            Criar cena
          </Link>
        )
      }
    >
      {tabletopId && query.isPending && <PanelNote role="status">Buscando as cenas…</PanelNote>}
      {query.isError && (
        <Notice tone="alert" onRetry={() => void query.refetch()}>
          {describeError(query.error)}
        </Notice>
      )}
      {(!tabletopId || (query.isSuccess && scenes.length === 0)) && (
        <FirstScene campaign={campaign} />
      )}
      {document && (
        <ul className="grid grid-cols-3 gap-2 md:gap-3 m-0 p-0 list-none">
          {shown.map((scene) => (
            <li key={scene.id} className="min-w-0">
              <Link
                to={`/mesa/${tabletopId}?${SCENE_PARAM}=${encodeURIComponent(scene.id)}`}
                className="grid h-full content-start overflow-hidden no-underline text-text bg-raised border border-line-strong rounded-md [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] hover:bg-hover-raised hover:border-muted focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
              >
                <ScenePreview
                  scene={scene}
                  library={document}
                  className="aspect-[16/10] border-b border-line-strong"
                />
                <span className="grid gap-px min-w-0 py-2 px-2.5">
                  <span className="truncate [font:700_var(--text-md)/1.35_var(--font-sans)]">
                    {scene.name}
                  </span>
                  {scene.id === activeSceneId && (
                    <span className="max-md:sr-only [font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted">
                      Última aberta
                    </span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {!showsAll && scenes.length > FIRST_SCENES && (
        <Button className="mt-3" onClick={() => setShowsAll(true)}>
          Ver as {scenes.length} cenas
        </Button>
      )}
    </CampaignPanel>
  );
}
