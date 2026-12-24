import { IconFileText } from "@tabler/icons-react";
import { lazy, Suspense, useState } from "react";
import { forgePath } from "@/api/forge";
import { describeError } from "@/api/describeError";
import { CampaignPanel } from "@/components/CampaignPanel";
import { Dialog } from "@/components/Dialog";
import { Notice } from "@/components/Notice";
import { PanelNote } from "@/components/PanelText";
import { useForge } from "@/hooks/forge/queries";
import type { Campaign } from "@/types/campaigns";

const ForgeReader = lazy(() =>
  import("@/components/ForgeReader").then((module) => ({ default: module.ForgeReader })),
);

export function CluesPanel({ campaign }: { campaign: Campaign }) {
  const isMaster = campaign.role === "master";
  const forge = useForge(forgePath({ campaignId: campaign.id }));
  const [readingId, setReadingId] = useState<string | null>(null);
  const clues = (forge.data?.documents ?? []).filter(({ shared }) => shared);
  const reading = clues.find(({ id }) => id === readingId);

  return (
    <CampaignPanel title={isMaster ? "Os jogadores já têm" : "Pistas do grupo"}>
      {forge.isPending && <PanelNote role="status">Buscando os documentos…</PanelNote>}
      {forge.isError && (
        <Notice tone="alert" onRetry={() => void forge.refetch()}>
          {describeError(forge.error)}
        </Notice>
      )}
      {forge.isSuccess && clues.length === 0 && (
        <PanelNote>
          {isMaster
            ? "Os documentos que você revelar na Forja aparecem aqui."
            : "Os documentos que o mestre revelar aparecem aqui."}
        </PanelNote>
      )}
      {clues.length > 0 && (
        <ul className="grid gap-0.5 max-h-[420px] overflow-y-auto -mx-2 my-0 p-0 list-none">
          {clues.map((clue) => (
            <li key={clue.id}>
              <button
                type="button"
                className="flex items-center gap-3 w-full py-1.5 px-2 text-left text-text rounded-sm cursor-pointer hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:-outline-offset-2"
                onClick={() => setReadingId(clue.id)}
              >
                <span
                  className="grid flex-none place-items-center size-11 overflow-hidden text-muted bg-raised rounded-xs [&_svg]:size-5"
                  aria-hidden="true"
                >
                  {clue.kind === "image" && clue.url ? (
                    <img className="size-full object-cover" src={clue.url} alt="" loading="lazy" />
                  ) : (
                    <IconFileText />
                  )}
                </span>
                <span className="min-w-0 [font:600_var(--text-md)/1.4_var(--font-sans)] wrap-anywhere">
                  {clue.title}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Dialog
        open={reading !== undefined}
        onOpenChange={(open) => !open && setReadingId(null)}
        title={reading?.title ?? ""}
        wide
      >
        <div className="flex flex-col h-[min(70dvh,720px)] min-h-0 [&_article]:p-0 [&_h2]:sr-only">
          <Suspense fallback={<PanelNote role="status">Abrindo…</PanelNote>}>
            {reading && <ForgeReader key={reading.id} document={reading} />}
          </Suspense>
        </div>
      </Dialog>
    </CampaignPanel>
  );
}
