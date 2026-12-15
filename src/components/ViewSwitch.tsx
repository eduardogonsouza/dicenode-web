import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { IconLayoutGrid, IconLayoutList } from "@tabler/icons-react";
import type { BrowseView } from "@/types/browse";
import styles from "@/styles/browse.module.scss";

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
      className={`${styles.browseButton} max-md:hidden`}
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
          className={styles.browseViewItem}
          aria-label={label}
          data-view-item=""
        >
          <Icon aria-hidden="true" />
          <span className={styles.browseViewText} data-view-text="" aria-hidden="true">
            {label}
          </span>
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
