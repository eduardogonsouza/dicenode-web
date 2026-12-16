import { Popover } from "@base-ui/react/popover";
import { IconFilter } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { buttonClass } from "@/components/Button";
import { plural } from "@/utils/format";
import { ViewSwitch } from "./ViewSwitch";
import type { BrowseView } from "@/types/browse";

const TRIGGER =
  "inline-flex flex-none items-center gap-[7px] h-[max(40px,var(--control-height,0px))] py-0 px-3 [font:600_var(--text-md)/1_var(--font-sans)] text-text bg-raised border border-solid border-line-strong rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] [&_svg]:size-[17px] hover:not-data-active:bg-hover data-active:not-hover:bg-brand-soft data-active:hover:bg-[#b026ff40] data-active:not-data-popup-open:border-brand data-active:[&_svg]:text-brand-ink focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2";
const WORD = "max-sm:hidden";
const POSITIONER = "z-30";
const SCROLL =
  "overflow-y-auto pt-2 px-4 pb-4 [scrollbar-width:thin] [scrollbar-color:var(--line-strong)_transparent]";
const DONE = "mt-0 mx-4 mb-4 justify-center";
const POPUP =
  "grid grid-rows-[minmax(0,1fr)_auto] w-[min(380px,calc(100vw-32px))] max-h-[min(560px,var(--available-height,75dvh))] overflow-hidden text-text bg-surface border border-solid border-line rounded-lg shadow-[var(--shadow-lg)]";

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
      <Popover.Trigger className={TRIGGER} aria-label={label} data-active={active > 0 || undefined}>
        <IconFilter aria-hidden="true" />
        <span className={WORD} aria-hidden="true">
          Filtros
        </span>
        {active > 0 && <span aria-hidden="true">· {active}</span>}
      </Popover.Trigger>
      {value && onChange && <ViewSwitch value={value} onChange={onChange} />}
      <Popover.Portal>
        <Popover.Positioner className={POSITIONER} sideOffset={8} align="end">
          <Popover.Popup className={POPUP} aria-label="Filtros">
            <div className={SCROLL}>{children}</div>
            <Popover.Close className={buttonClass("primary", DONE)}>
              Ver {plural(results, "resultado", "resultados")}
            </Popover.Close>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
