import { useState } from "react";
import { ImportJsonDialog } from "@/components/ImportJsonDialog";
import { OptionsMenu } from "@/components/OptionsMenu";
import type { ImportTarget } from "@/hooks/transfer/saveItem";
import { useJsonDownload, type ImageScopes } from "@/hooks/transfer/useJsonDownload";
import type { TakenName } from "@/hooks/transfer/useJsonImport";
import type { RawItem } from "@/types/transfer";

interface JsonMenuProps {
  importTitle: string;
  target: ImportTarget;
  taken: readonly TakenName[];
  exportItems: readonly RawItem[];
  exportTitle: string;
  imageScopes?: ImageScopes;
}

export function JsonMenu({
  importTitle,
  target,
  taken,
  exportItems,
  exportTitle,
  imageScopes = [target.campaignId],
}: JsonMenuProps) {
  const [open, setOpen] = useState(false);
  const [visit, setVisit] = useState(0);
  const download = useJsonDownload(target.kind, imageScopes);

  return (
    <>
      <OptionsMenu
        label="JSON"
        options={[
          {
            label: "Importar JSON…",
            onSelect: () => {
              setVisit(visit + 1);
              setOpen(true);
            },
          },
          ...(exportItems.length > 0
            ? [download("Baixar tudo em JSON", () => exportItems, exportTitle)]
            : []),
        ]}
      />
      <ImportJsonDialog
        key={visit}
        open={open}
        onOpenChange={setOpen}
        title={importTitle}
        target={target}
        taken={taken}
      />
    </>
  );
}
