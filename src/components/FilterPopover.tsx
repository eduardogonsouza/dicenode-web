import { Popover } from "@base-ui/react/popover";
import { IconFilter } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { buttonClass } from "@/components/Button";
import { plural } from "@/utils/format";
import styles from "@/styles/browse.module.scss";
import { ViewSwitch } from "./ViewSwitch";
import type { BrowseView } from "@/types/browse";

interface FilterPopoverProps {
  active: number;
  results: number;
  value?: BrowseView;
  onChange?: (view: BrowseView) => void;
  children: ReactNode;
}

export function FilterPopover({ active, results, value, onChange, children }: FilterPopoverProps) {
  const label = active > 0 ? `Filtros, ${plural(active, "marcado", "marcados")}` : "Filtros";
  return (
    <Popover.Root>
      <Popover.Trigger
        className={styles.browseFilterButton}
        aria-label={label}
        data-active={active > 0 || undefined}
      >
        <IconFilter aria-hidden="true" />
        <span className={`${styles.browseFilterWord} max-sm:hidden`} aria-hidden="true">
          Filtros
        </span>
        {active > 0 && <span aria-hidden="true">· {active}</span>}
      </Popover.Trigger>
      {value && onChange && <ViewSwitch value={value} onChange={onChange} />}
      <Popover.Portal>
        <Popover.Positioner className={styles.browsePositioner} sideOffset={8} align="end">
          <Popover.Popup className={styles.browsePopup} aria-label="Filtros">
            <div className={styles.browsePopupScroll}>{children}</div>
            <Popover.Close className={buttonClass("primary", styles.browsePopupDone)}>
              Ver {plural(results, "resultado", "resultados")}
            </Popover.Close>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
