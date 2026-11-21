import { PageTabs } from "@/components/PageTabs";
import type { CatalogEntry } from "@/types/ordem";
import type { KindSpec } from "@/utils/catalog/kinds";

interface KindPickerProps {
  kind: KindSpec;
  kinds: readonly KindSpec[];
  entries: CatalogEntry[] | undefined;
  root: string;
  suffix: string;
}

export function KindPicker({ kind, kinds, entries, root, suffix }: KindPickerProps) {
  return (
    <PageTabs
      label="Partes do catálogo"
      tabs={kinds.map((spec) => ({
        to: `${root}/${spec.path}${suffix}`,
        label: spec.label,
        icon: spec.icon,
        current: spec.kind === kind.kind,
        count: entries?.filter((item) => item.kind === spec.kind).length,
      }))}
    />
  );
}
