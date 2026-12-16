import { useState } from "react";
import { z } from "zod";
import { forgePath } from "@/api/forge";
import { useForge } from "@/hooks/forge/queries";
import { unseenCount } from "@/utils/forge/files";
import { readStored, writeStored } from "@/utils/storage";
import { ForgeShelf } from "./ForgeShelf";
import { IconForge } from "./IconForge";

const FORGE_CUBE =
  "fixed z-2 top-2.5 right-[54px] grid place-items-center size-11 p-0 text-on-brand bg-brand border-none rounded-md shadow-md cursor-pointer motion-safe:not-in-data-reduce-motion:[transition:translate_var(--duration-state)_var(--ease-out)] [&_svg]:size-6 hover:not-active:-translate-y-px active:translate-y-px focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[3px]";
const FORGE_CUBE_BADGE =
  "absolute -top-1.5 -right-1.5 min-w-5 h-5 py-0 px-[5px] [font:700_var(--text-xs)/20px_var(--font-sans)] text-bg text-center bg-text rounded-full shadow-md";

const seenSchema = z.string();

function seenKey(tabletopId: string) {
  return `dicenode-forja-visto:${tabletopId}`;
}

export function ForgeCube({ tabletopId }: { tabletopId: string }) {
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

  const label =
    fresh > 0
      ? `Abrir a forja, ${fresh} ${fresh === 1 ? "documento novo" : "documentos novos"}`
      : "Abrir a forja";

  return (
    <>
      <button type="button" className={FORGE_CUBE} aria-label={label} onClick={show}>
        <IconForge aria-hidden="true" stroke={1.7} />
        {fresh > 0 && (
          <span className={FORGE_CUBE_BADGE} aria-hidden="true">
            {fresh > 9 ? "9+" : fresh}
          </span>
        )}
      </button>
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
