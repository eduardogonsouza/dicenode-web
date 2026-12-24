import { IconX } from "@tabler/icons-react";
import { useCallback, useEffect, useState } from "react";
import { forgePath } from "@/api/forge";
import { ForgeReader } from "@/components/ForgeReader";
import { useForge } from "@/hooks/forge/queries";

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
      className="size-full max-w-none max-h-none m-0 p-0 overflow-hidden text-text bg-bg border-none overscroll-contain open:flex open:flex-col backdrop:bg-bg"
      aria-label={found.title}
      onClose={(event) => !event.currentTarget.open && setClosed(true)}
    >
      <div className="flex flex-none items-center justify-between gap-3 py-2 px-4">
        <h2 className="m-0 min-w-0 [font:800_clamp(var(--text-xl),2.6vw,var(--text-pause))/1.2_var(--font-sans)] text-text wrap-anywhere">
          {found.title}
        </h2>
        <button
          type="button"
          className="grid flex-none place-items-center size-11 p-0 text-text bg-transparent border border-line-strong rounded-md cursor-pointer [&_svg]:size-5 focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
          aria-label="Fechar e voltar à mesa"
          onClick={() => setClosed(true)}
        >
          <IconX aria-hidden="true" />
        </button>
      </div>
      {found.kind === "image" ? (
        <img className="flex-1 w-full min-h-0 object-contain" src={found.url} alt={found.title} />
      ) : (
        <div className="flex flex-1 flex-col min-h-0 [&_header]:hidden min-[1400px]:[&>article]:[zoom:1.5] min-[2200px]:[&>article]:[zoom:2]">
          <ForgeReader document={found} />
        </div>
      )}
    </dialog>
  );
}
