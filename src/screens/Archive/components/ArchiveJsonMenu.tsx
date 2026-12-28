import { JsonMenu } from "@/components/JsonMenu";
import type { ArchiveEntry, ObjectItem } from "@/types/archive";
import { writeCreature, writeObject } from "@/utils/transfer/bestiary";

interface ArchiveJsonMenuProps {
  view: "creatures" | "objects";
  campaignId: string | null;
  title: string;
  entries: readonly ArchiveEntry[];
  objects: readonly ObjectItem[];
}

export function ArchiveJsonMenu({
  view,
  campaignId,
  title,
  entries,
  objects,
}: ArchiveJsonMenuProps) {
  const shared = { exportTitle: title, imageScopes: [campaignId, null] };
  return view === "creatures" ? (
    <JsonMenu
      importTitle="Importar criaturas"
      target={{ kind: "criaturas", campaignId }}
      taken={entries}
      exportItems={entries.map(writeCreature)}
      {...shared}
    />
  ) : (
    <JsonMenu
      importTitle="Importar objetos"
      target={{ kind: "objetos", campaignId }}
      taken={objects}
      exportItems={objects.map(writeObject)}
      {...shared}
    />
  );
}
