import { IconCube } from "@tabler/icons-react";
import { useState } from "react";
import { z } from "zod";
import { forgePath } from "@/api/forge";
import { useForge } from "@/hooks/forge/queries";
import { unseenCount } from "@/utils/forge/files";
import { readStored, writeStored } from "@/utils/storage";
import { ForgeShelf } from "./ForgeShelf";
import styles from "@/styles/forge.module.scss";

const seenSchema = z.string();

function seenKey(tabletopId: string) {
  return `dicenode-forja-visto:${tabletopId}`;
}

/** The player's cube: one tap opens every document of the table's forge. */
export function ForgeCube({ tabletopId }: { tabletopId: string }) {
  const forge = useForge(forgePath({ tabletopId }), { poll: true });
  const [open, setOpen] = useState(false);
  const [seenAt, setSeenAt] = useState(() => readStored(seenKey(tabletopId), seenSchema));
  const [openedSeenAt, setOpenedSeenAt] = useState<string | null>(null);
  const documents = forge.data?.documents ?? [];
  const fresh = unseenCount(documents, seenAt);

  const show = () => {
    setOpenedSeenAt(seenAt);
    // Remember the newest document by the server's clock, not this phone's.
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
      <button type="button" className={styles.forgeCube} aria-label={label} onClick={show}>
        <IconCube aria-hidden="true" stroke={1.7} />
        {fresh > 0 && (
          <span className={styles.forgeCubeBadge} aria-hidden="true">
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
