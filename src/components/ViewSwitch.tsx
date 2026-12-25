import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { IconLayoutGrid, IconLayoutList } from "@tabler/icons-react";
import type { BrowseView } from "@/types/browse";

const VIEWS = [
  { value: "list", label: "Lista", Icon: IconLayoutList },
  { value: "grid", label: "Grade", Icon: IconLayoutGrid },
] as const;

interface ViewSwitchProps {
  value: BrowseView;
  onChange: (view: BrowseView) => void;
}

export function ViewSwitch({ value, onChange }: ViewSwitchProps) {
  return (
    <ToggleGroup
      className="grid grid-cols-2 gap-0.5 mt-2 mb-3 h-[max(40px,var(--control-height,0px))] p-[3px] bg-surface border border-solid border-line rounded-md max-md:hidden"
      aria-label="Como mostrar"
      value={[value]}
      onValueChange={(next) => {
        const [picked] = next;
        if (picked) onChange(picked as BrowseView);
      }}
    >
      {VIEWS.map(({ value: view, label, Icon }) => (
        <Toggle
          key={view}
          value={view}
          className="inline-flex items-center justify-center gap-[7px] py-0 px-3 [font:600_var(--text-sm)/1_var(--font-sans)] text-muted bg-transparent border-0 rounded-sm cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] [&_svg]:size-[17px] hover:not-data-pressed:text-text hover:not-data-pressed:bg-hover data-pressed:text-text data-pressed:bg-brand-soft data-pressed:shadow-[inset_0_0_0_1px_var(--brand)] focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-1"
          aria-label={label}
          data-view-item=""
        >
          <Icon aria-hidden="true" />
          <span data-view-text="" aria-hidden="true">
            {label}
          </span>
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
