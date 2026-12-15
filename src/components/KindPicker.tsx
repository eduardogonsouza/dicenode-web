import { PageTabs } from "@/components/PageTabs";
import type { CatalogEntry } from "@/types/ordem";
import { KIND_GROUPS, type KindSpec } from "@/utils/catalog/kinds";

interface KindPickerProps {
  kind: KindSpec;
  kinds: readonly KindSpec[];
  entries: CatalogEntry[] | undefined;
  root: string;
  suffix: string;
}

export function KindPicker({ kind, kinds, entries, root, suffix }: KindPickerProps) {
  const countOf = (spec: KindSpec) => entries?.filter((item) => item.kind === spec.kind).length;
  const groups = KIND_GROUPS.map((group) => ({
    label: group.label,
    specs: kinds.filter((spec) => group.kinds.includes(spec.kind)),
  })).filter((group) => group.specs.length > 0);
  const open = groups.find((group) => group.specs.some((spec) => spec.kind === kind.kind));

  return (
    <>
      <PageTabs
        label="Partes do catálogo"
        variant="group"
        tabs={groups.map((group) => {
          const [first] = group.specs as [KindSpec];
          return {
            to: `${root}/${first.path}${suffix}`,
            label: group.label,
            current: group === open,
            count: entries && group.specs.reduce((sum, spec) => sum + (countOf(spec) ?? 0), 0),
          };
        })}
      />
      {open && open.specs.length > 1 && (
        <PageTabs
          label={open.label}
          tabs={open.specs.map((spec) => ({
            to: `${root}/${spec.path}${suffix}`,
            label: spec.label,
            icon: spec.icon,
            current: spec.kind === kind.kind,
            count: countOf(spec),
          }))}
        />
      )}
    </>
  );
}
