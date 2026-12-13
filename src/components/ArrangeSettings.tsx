import { useSortable } from "@dnd-kit/react/sortable";
import { Switch } from "@base-ui/react/switch";
import { IconGripVertical, type TablerIcon } from "@tabler/icons-react";
import { useId } from "react";
import { dockArrangement, PANELS } from "@/components/PanelDock";
import { SortableArea } from "@/components/SortableArea";
import { TextButton } from "@/components/TextButton";
import { RAIL_ITEMS, railArrangement } from "@/components/ToolRail";
import { moveWithin, toggleHidden, type Arrangement } from "@/utils/tabletop/editor/preferences";
import type { DockPanelId } from "@/types/editor";
import styles from "@/styles/components.module.scss";

interface ArrangeItem<T extends string> {
  id: T;
  label: string;
  icon: TablerIcon;
}

interface ArrangeListProps<T extends string> {
  title: string;
  items: readonly ArrangeItem<T>[];
  arrangement: Arrangement<T>;
  onChange: (next: Arrangement<T>) => void;
}

interface ArrangeRowProps {
  item: ArrangeItem<string>;
  index: number;
  shown: boolean;
  onToggle: () => void;
}

function ArrangeRow({ item: { id, label, icon: Icon }, index, shown, onToggle }: ArrangeRowProps) {
  const switchId = useId();
  const { ref, handleRef, isDragging } = useSortable({ id, index });
  return (
    <li ref={ref} className={styles.arrangeRow} data-dragging={isDragging || undefined}>
      <button
        ref={handleRef}
        type="button"
        className={styles.arrangeHandle}
        aria-label={`Mover ${label}`}
      >
        <IconGripVertical aria-hidden="true" stroke={1.6} />
      </button>
      <Icon className={styles.arrangeIcon} aria-hidden="true" stroke={1.6} />
      <label htmlFor={switchId} className={styles.arrangeName} data-hidden={!shown || undefined}>
        {label}
      </label>
      <Switch.Root
        id={switchId}
        className={`${styles.paperControlsSwitch} pointer-coarse:before:absolute pointer-coarse:before:inset-x-[-6px] pointer-coarse:before:inset-y-[-14px] pointer-coarse:before:content-['']`}
        checked={shown}
        onCheckedChange={onToggle}
      >
        <Switch.Thumb className={styles.paperControlsSwitchThumb} />
      </Switch.Root>
    </li>
  );
}

function ArrangeList<T extends string>({
  title,
  items,
  arrangement,
  onChange,
}: ArrangeListProps<T>) {
  const ordered = arrangement.order.flatMap((id) => items.filter((item) => item.id === id));
  const ids = ordered.map(({ id }) => id);
  return (
    <div className={styles.arrangeBlock}>
      <h4 className={styles.arrangeTitle}>{title}</h4>
      <SortableArea
        onMove={(from, to) =>
          onChange({ ...arrangement, order: moveWithin(arrangement.order, ids, from, to) })
        }
      >
        <ul className={styles.tableSettingsList}>
          {ordered.map((item, index) => (
            <ArrangeRow
              key={item.id}
              item={item}
              index={index}
              shown={!arrangement.hidden.includes(item.id)}
              onToggle={() => onChange(toggleHidden(arrangement, item.id))}
            />
          ))}
        </ul>
      </SortableArea>
    </div>
  );
}

export function ArrangeSettings({ panels }: { panels: readonly DockPanelId[] }) {
  const rail = railArrangement.useArrangement();
  const dock = dockArrangement.useArrangement();
  const panelItems = panels.map((id) => ({ id, ...PANELS[id] }));
  return (
    <section className={styles.tableSettingsGroup} aria-label="Trilho e painéis">
      <header className={styles.tableSettingsHead}>
        <h3 className={styles.tableSettingsTitle}>Trilho e painéis</h3>
        <p className={styles.tableSettingsNote}>
          Arraste para mudar a ordem, aqui ou direto nas barras. O que ficar desligado vai para Mais
          ferramentas ou para o Ctrl+K.
        </p>
      </header>
      <ArrangeList
        title="Barra da esquerda"
        items={RAIL_ITEMS}
        arrangement={rail}
        onChange={railArrangement.setArrangement}
      />
      <ArrangeList
        title="Barra da direita"
        items={panelItems}
        arrangement={dock}
        onChange={dockArrangement.setArrangement}
      />
      <TextButton
        className={styles.arrangeReset}
        onClick={() => {
          railArrangement.resetArrangement();
          dockArrangement.resetArrangement();
        }}
      >
        Voltar ao padrão
      </TextButton>
    </section>
  );
}
