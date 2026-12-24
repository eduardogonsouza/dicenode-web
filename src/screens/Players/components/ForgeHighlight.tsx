import { IconX } from "@tabler/icons-react";
import { useCallback, useEffect, useState } from "react";
import { forgePath } from "@/api/forge";
import { ForgeReader } from "@/components/ForgeReader";
import { useForge } from "@/hooks/forge/queries";

const HIGHLIGHT =
  "size-full max-w-none max-h-none m-0 p-0 overflow-hidden text-text bg-bg border-none overscroll-contain open:flex open:flex-col backdrop:bg-bg";
const HIGHLIGHT_BAR = "flex flex-none items-center justify-between gap-3 py-2 px-4";
const HIGHLIGHT_TITLE =
  "m-0 min-w-0 [font:800_clamp(var(--text-xl),2.6vw,var(--text-pause))/1.2_var(--font-sans)] text-text wrap-anywhere";
const HIGHLIGHT_CLOSE =
  "grid flex-none place-items-center size-11 p-0 text-text bg-transparent border border-line-strong rounded-md cursor-pointer [&_svg]:size-5 focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2";
const HIGHLIGHT_IMAGE = "flex-1 w-full min-h-0 object-contain";
const HIGHLIGHT_BODY =
  "flex flex-1 flex-col min-h-0 [&_header]:hidden min-[1400px]:[&>article]:[zoom:1.5] min-[2200px]:[&>article]:[zoom:2]";

export function ForgeHighlight({
  tabletopId,
  documentId,
}: {
  tabletopId: string;
  documentId: string;
}) {
  const { data, refetch } = useForge(forgePath({ tabletopId }), { poll: true });
  const [closed, setClosed] = useState(false);
  const found = data?.documents.find((entry) => entry.id === documentId && entry.shared);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  const open = useCallback((dialog: HTMLDialogElement | null) => {
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  if (closed || !found?.url) {
    return null;
  }

  return (
    <dialog
      ref={open}
      className={HIGHLIGHT}
      aria-label={found.title}
      onClose={(event) => !event.currentTarget.open && setClosed(true)}
    >
      <div className={HIGHLIGHT_BAR}>
        <h2 className={HIGHLIGHT_TITLE}>{found.title}</h2>
        <button
          type="button"
          className={HIGHLIGHT_CLOSE}
          aria-label="Fechar e voltar à mesa"
          onClick={() => setClosed(true)}
        >
          <IconX aria-hidden="true" />
        </button>
      </div>
      {found.kind === "image" ? (
        <img className={HIGHLIGHT_IMAGE} src={found.url} alt={found.title} />
      ) : (
        <div className={HIGHLIGHT_BODY}>
          <ForgeReader document={found} />
        </div>
      )}
    </dialog>
  );
}
