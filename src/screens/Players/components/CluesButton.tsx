import { IconFolder } from "@tabler/icons-react";
import { useState } from "react";
import { z } from "zod";
import { forgePath } from "@/api/forge";
import { Button } from "@/components/Button";
import { useForge } from "@/hooks/forge/queries";
import { unseenCount } from "@/utils/forge/files";
import { plural } from "@/utils/format";
import { readStored, writeStored } from "@/utils/storage";
import { ForgeShelf } from "./ForgeShelf";

const seenSchema = z.string();

function seenKey(tabletopId: string) {
  return `dicenode-forja-visto:${tabletopId}`;
}

export function CluesButton({ tabletopId }: { tabletopId: string }) {
  const forge = useForge(forgePath({ tabletopId }), { poll: true });
  const [open, setOpen] = useState(false);
  const [seenAt, setSeenAt] = useState(() => readStored(seenKey(tabletopId), seenSchema));
  const [openedSeenAt, setOpenedSeenAt] = useState<string | null>(null);
  const documents = forge.data?.documents ?? [];
  const fresh = unseenCount(documents, seenAt);

  const show = () => {
    setOpenedSeenAt(seenAt);
    const newest = documents.reduce<string | null>(
      (latest, document) =>
        latest === null || Date.parse(document.createdAt) > Date.parse(latest)
          ? document.createdAt
          : latest,
      seenAt,
    );
    if (newest !== null) {
      setSeenAt(newest);
      writeStored(seenKey(tabletopId), newest);
    }
    setOpen(true);
    void forge.refetch();
  };

  return (
    <>
      <Button
        className="relative"
        aria-label={
          fresh > 0
            ? `Pistas: ${documents.length}, ${plural(fresh, "nova", "novas")}`
            : `Pistas: ${documents.length}`
        }
        onClick={show}
      >
        <IconFolder aria-hidden="true" />
        Pistas
        <span className="[font-family:var(--font-stencil)] text-[length:var(--text-lg)] font-normal leading-none tabular-nums">
          {documents.length}
        </span>
        {fresh > 0 && (
          <span
            className="absolute -top-1 -right-1 size-3 bg-brand border-2 border-bg rounded-full"
            aria-hidden="true"
          />
        )}
      </Button>
      {open && (
        <ForgeShelf
          documents={documents}
          loading={forge.isPending}
          failed={forge.isError && !forge.data}
          seenAt={openedSeenAt}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
