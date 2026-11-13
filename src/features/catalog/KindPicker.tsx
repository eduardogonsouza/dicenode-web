import { useState } from "react";
import { Cabinet, CabinetDrawer, CabinetTrigger } from "@/components/Cabinet";
import { PageTabs } from "@/components/PageTabs";
import { useMediaQuery } from "@/lib/useMediaQuery";
import type { CatalogEntry } from "@/types/ordem";
import { KINDS, type KindSpec } from "./kinds";
import styles from "./catalog.module.scss";

interface KindPickerProps {
  kind: KindSpec;
  entries: CatalogEntry[] | undefined;
}

export function KindPicker({ kind, entries }: KindPickerProps) {
  const narrow = useMediaQuery("(max-width: 760px)");
  const [open, setOpen] = useState(false);
  const countOf = (spec: KindSpec) => entries?.filter((item) => item.kind === spec.kind).length;
  const kinds = KINDS.map((entry) => ({
    to: `/catalogo/${entry.path}`,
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
