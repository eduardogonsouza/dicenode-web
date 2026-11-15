import { useState } from "react";
import { Cabinet, CabinetDrawer, CabinetTrigger } from "@/components/Cabinet";
import { PageTabs } from "@/components/PageTabs";
import { useMediaQuery } from "@/hooks/browser";
import type { CatalogEntry } from "@/types/ordem";
import type { KindSpec } from "@/utils/catalog/kinds";
import styles from "@/styles/catalog.module.scss";

interface KindPickerProps {
  kind: KindSpec;
  kinds: readonly KindSpec[];
  entries: CatalogEntry[] | undefined;
  suffix: string;
}

export function KindPicker({ kind, kinds: specs, entries, suffix }: KindPickerProps) {
  const narrow = useMediaQuery("(max-width: 760px)");
  const [open, setOpen] = useState(false);
  const countOf = (spec: KindSpec) => entries?.filter((item) => item.kind === spec.kind).length;
  const kinds = specs.map((entry) => ({
    to: `/catalogo/${entry.path}${suffix}`,
    label: entry.label,
    icon: entry.icon,
    current: entry.kind === kind.kind,
    count: countOf(entry),
  }));

  if (!narrow) {
    return <PageTabs label="Partes do catálogo" tabs={kinds} />;
  }
  return (
    <>
      <CabinetTrigger
        label={kind.label}
        icon={kind.icon}
        count={countOf(kind)}
        hint="Trocar"
        className={styles.catalogKindTrigger}
        onOpen={() => setOpen(true)}
      />
      <Cabinet open={open} onOpenChange={setOpen} title="Gavetas do catálogo">
        {kinds.map((entry) => (
          <CabinetDrawer key={entry.to} {...entry} onSelect={() => setOpen(false)} />
        ))}
      </Cabinet>
    </>
  );
}
