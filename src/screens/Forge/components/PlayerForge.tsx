import { IconFileText } from "@tabler/icons-react";
import { useState } from "react";
import { describeError } from "@/api/describeError";
import { forgePath } from "@/api/forge";
import { EmptyState } from "@/components/EmptyState";
import { ForgeStatus } from "@/components/ForgeParts";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { TableLink } from "@/components/TableLink";
import { useForge } from "@/hooks/forge/queries";
import { sortDocuments } from "@/utils/forge/files";
import type { Campaign } from "@/types/campaigns";
import { ForgeCard } from "./ForgeCard";
import { ForgeViewer } from "./ForgeViewer";

export function PlayerForge({ campaign }: { campaign: Campaign }) {
  const forge = useForge(forgePath({ campaignId: campaign.id }), { poll: true });
  const [readingId, setReadingId] = useState<string | null>(null);
  const documents = sortDocuments(
    (forge.data?.documents ?? []).filter(({ shared }) => shared),
    "recentes",
  );
  const reading = documents.find(({ id }) => id === readingId);

  return (
    <>
      <PageHeader title="Forja">
        <TableLink campaign={campaign} />
      </PageHeader>
      {forge.isPending && <ForgeStatus>Buscando os documentos…</ForgeStatus>}
      {forge.isError && (
        <Notice tone="alert" onRetry={() => void forge.refetch()}>
          {describeError(forge.error)}
        </Notice>
      )}
      {forge.isSuccess && documents.length === 0 && (
        <EmptyState icon={IconFileText} title="Nenhum documento ainda">
          Quando o mestre revelar um documento, ele aparece aqui e na mesa.
        </EmptyState>
      )}
      {documents.length > 0 && (
        <ul
          className="grid grid-cols-2 gap-x-3.5 gap-y-5 m-0 p-0 list-none md:grid-cols-[repeat(auto-fill,minmax(230px,1fr))] md:gap-x-5 md:gap-y-7"
          aria-label="Documentos"
        >
          {documents.map((document) => (
            <ForgeCard
              key={document.id}
              document={document}
              onOpen={() => setReadingId(document.id)}
            />
          ))}
        </ul>
      )}
      {reading && <ForgeViewer document={reading} onClose={() => setReadingId(null)} />}
    </>
  );
}
