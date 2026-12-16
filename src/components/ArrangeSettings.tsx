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
import {
  PAPER_CONTROLS_SWITCH,
  PAPER_CONTROLS_SWITCH_THUMB,
  TABLE_SETTINGS_LIST,
  TABLE_SETTINGS_GROUP,
  TABLE_SETTINGS_HEAD,
  TABLE_SETTINGS_TITLE,
  TABLE_SETTINGS_NOTE,
} from "./settingsClasses";

const ARRANGE_ROW =
  "flex items-center gap-2.5 py-1.5 bg-surface border-b border-line last:border-b-0 data-dragging:relative data-dragging:z-1 data-dragging:border-b-transparent data-dragging:shadow-md";
const ARRANGE_HANDLE =
  "grid place-items-center flex-none w-8 h-9 -ml-2 p-0 text-muted bg-transparent border-0 rounded-sm cursor-grab touch-none [&_svg]:size-[18px] not-in-data-dragging:hover:text-text focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-1 in-data-dragging:cursor-grabbing in-data-dragging:text-text";
const ARRANGE_ICON = "flex-none size-5 text-text";
const ARRANGE_NAME =
  "flex-1 min-w-0 [font:600_var(--text-control)/1.35_var(--font-sans)] text-text cursor-pointer data-hidden:text-muted data-hidden:font-normal";
const ARRANGE_BLOCK = "grid pt-3.5";
const ARRANGE_TITLE = "m-0 pb-0.5 [font:600_var(--text-md)/1.4_var(--font-sans)] text-muted";
const ARRANGE_RESET = "justify-self-start mt-4";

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
    <li ref={ref} className={ARRANGE_ROW} data-dragging={isDragging || undefined}>
      <button
        ref={handleRef}
        type="button"
        className={ARRANGE_HANDLE}
        aria-label={`Mover ${label}`}
      >
        <IconGripVertical aria-hidden="true" stroke={1.6} />
      </button>
      <Icon className={ARRANGE_ICON} aria-hidden="true" stroke={1.6} />
      <label htmlFor={switchId} className={ARRANGE_NAME} data-hidden={!shown || undefined}>
        {label}
      </label>
      <Switch.Root
        id={switchId}
        className={PAPER_CONTROLS_SWITCH}
        checked={shown}
        onCheckedChange={onToggle}
      >
        <Switch.Thumb className={PAPER_CONTROLS_SWITCH_THUMB} />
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
    <div className={ARRANGE_BLOCK}>
      <h4 className={ARRANGE_TITLE}>{title}</h4>
      <SortableArea
        onMove={(from, to) =>
          onChange({ ...arrangement, order: moveWithin(arrangement.order, ids, from, to) })
        }
      >
        <ul className={TABLE_SETTINGS_LIST}>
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
    <section className={TABLE_SETTINGS_GROUP} aria-label="Botões das barras">
      <header className={TABLE_SETTINGS_HEAD}>
        <h3 className={TABLE_SETTINGS_TITLE}>Botões das barras</h3>
        <p className={TABLE_SETTINGS_NOTE}>
          Arraste para mudar a ordem, aqui ou nas barras. Ferramenta desligada vai para Mais
          ferramentas, e painel desligado abre pelo Ctrl+K.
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
        className={ARRANGE_RESET}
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
