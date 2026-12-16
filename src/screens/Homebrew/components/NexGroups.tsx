import { IconChevronDown, IconMinus, IconPencil, IconPlus, IconTrash } from "@tabler/icons-react";
import { IconButton } from "@/components/IconButton";
import { FIELD_BASE } from "@/components/formClasses";
import { FORM_CONTROLS_LABEL } from "@/components/controlClasses";

const HOMEBREW_GROUP_ITEM = "grid gap-2 py-1.5 px-0 [border-bottom:1px_solid_var(--line)]";

const HOMEBREW_GROUP_ITEM_HEAD = "flex flex-wrap items-center gap-[6px_10px]";

const HOMEBREW_GROUP_MOVE =
  "inline-flex items-center border border-solid border-line-strong rounded-sm";

const HOMEBREW_GROUP_WHERE =
  "min-w-13 py-0 px-1 [font:400_var(--text-lg)/1_var(--font-stencil)] text-center";

const HOMEBREW_GROUP_NAME = "[flex:1_1_140px] [font:800_var(--text-lg)/1.25_var(--font-sans)]";

const HOMEBREW_GROUP_KIND =
  "py-0.5 px-1.5 text-text bg-raised border border-solid border-line-strong rounded-sm [font:600_var(--text-xs)/1.2_var(--font-sans)]";

const HOMEBREW_GROUP_EDIT = "grid gap-1.5";

const HOMEBREW_GROUPS = "grid gap-2";

const HOMEBREW_GROUP_LIST = "grid gap-1.5 m-0 p-0 list-none";

const HOMEBREW_GROUP =
  "border border-solid border-line rounded-md data-open:border-line-strong data-open:bg-bg";

const HOMEBREW_GROUP_HEAD = [
  "flex items-center gap-3 w-full min-h-11 py-1.5 px-3 border-0 [background:none] text-text text-left cursor-pointer",
  "[&>svg]:flex-none [&>svg]:w-4.5 [&>svg]:h-4.5 [&>svg]:ml-auto",
  "[&>svg]:[transition:rotate_var(--duration-state)_var(--ease-out)] [&[aria-expanded=true]>svg]:[rotate:180deg]",
  "focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:-2px]",
].join(" ");

const HOMEBREW_GROUP_TITLE =
  "flex-none min-w-13 [font:400_var(--text-touch)/1_var(--font-stencil)]";

const HOMEBREW_GROUP_SUMMARY =
  "min-w-0 overflow-hidden [font:400_var(--text-md)/1.3_var(--font-sans)] text-muted text-ellipsis whitespace-nowrap";

const HOMEBREW_GROUP_BODY = "grid gap-2.5 p-[0_12px_12px]";

const HOMEBREW_GROUP_ITEMS = "grid m-0 p-0 list-none [border-top:1px_solid_var(--line)]";

const HOMEBREW_GROUP_ADDERS =
  "grid [grid-template-columns:repeat(auto-fill,minmax(170px,1fr))] gap-1.5";

const HOMEBREW_GROUP_ADDER = [
  "min-h-11 py-2 px-2.5 border border-solid border-line-strong rounded-md bg-surface text-text",
  "[font:700_var(--text-md)/1.25_var(--font-sans)] cursor-pointer hover:bg-hover hover:text-text",
  "focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px]",
].join(" ");

const FORM_CONTROLS_INPUT = `${FIELD_BASE} w-full py-2 px-3 resize-y`;

export interface GroupItem {
  key: string;
  name: string;
  kind: "habilidade" | "regra";
  where: string;
  earlier: (() => void) | null;
  later: (() => void) | null;
  remove: () => void;
  edit: {
    open: boolean;
    toggle: () => void;
    description: string;
    onName: (name: string) => void;
    onDescription: (description: string) => void;
  } | null;
}

export interface NexGroup {
  key: string;
  title: string;
  items: GroupItem[];
  adders: { label: string; onAdd: () => void }[];
}

interface NexGroupsProps {
  title: string;
  groups: NexGroup[];
  open: string | null;
  onOpen: (key: string | null) => void;
}

function Item({ item }: { item: GroupItem }) {
  return (
    <li className={HOMEBREW_GROUP_ITEM}>
      <div className={HOMEBREW_GROUP_ITEM_HEAD}>
        <span className={HOMEBREW_GROUP_MOVE}>
          <IconButton
            label={`Mover ${item.name} para antes`}
            disabled={!item.earlier}
            onClick={() => item.earlier?.()}
          >
            <IconMinus aria-hidden="true" />
          </IconButton>
          <span className={HOMEBREW_GROUP_WHERE}>{item.where}</span>
          <IconButton
            label={`Mover ${item.name} para depois`}
            disabled={!item.later}
            onClick={() => item.later?.()}
          >
            <IconPlus aria-hidden="true" />
          </IconButton>
        </span>
        <span className={HOMEBREW_GROUP_NAME}>{item.name}</span>
        <span className={HOMEBREW_GROUP_KIND}>{item.kind}</span>
        {item.edit && (
          <IconButton
            label={`Editar ${item.name}`}
            aria-pressed={item.edit.open}
            onClick={item.edit.toggle}
          >
            <IconPencil aria-hidden="true" />
          </IconButton>
        )}
        <IconButton label={`Tirar ${item.name} do ${item.where}`} onClick={item.remove}>
          <IconTrash aria-hidden="true" />
        </IconButton>
      </div>
      {item.edit?.open && (
        <div className={HOMEBREW_GROUP_EDIT}>
          <input
            aria-label={`Nome de ${item.name}`}
            className={FORM_CONTROLS_INPUT}
            value={item.name}
            onChange={(event) => item.edit?.onName(event.target.value)}
          />
          <textarea
            aria-label={`O que ${item.name} faz`}
            className={FORM_CONTROLS_INPUT}
            rows={3}
            placeholder="O que faz"
            value={item.edit.description}
            onChange={(event) => item.edit?.onDescription(event.target.value)}
          />
        </div>
      )}
    </li>
  );
}

export function NexGroups({ title, groups, open, onOpen }: NexGroupsProps) {
  return (
    <section className={HOMEBREW_GROUPS} aria-label={title}>
      <span className={FORM_CONTROLS_LABEL}>{title}</span>
      <ol className={HOMEBREW_GROUP_LIST}>
        {groups.map((group) => {
          const isOpen = group.key === open;
          return (
            <li key={group.key} className={HOMEBREW_GROUP} data-open={isOpen || undefined}>
              <button
                type="button"
                className={HOMEBREW_GROUP_HEAD}
                aria-expanded={isOpen}
                onClick={() => onOpen(isOpen ? null : group.key)}
              >
                <span className={HOMEBREW_GROUP_TITLE}>{group.title}</span>
                {!isOpen && (
                  <span className={HOMEBREW_GROUP_SUMMARY}>
                    {group.items.map((item) => item.name).join(" · ") || "nada"}
                  </span>
                )}
                <IconChevronDown aria-hidden="true" />
              </button>
              {isOpen && (
                <div className={HOMEBREW_GROUP_BODY}>
                  {group.items.length > 0 && (
                    <ul className={HOMEBREW_GROUP_ITEMS}>
                      {group.items.map((item) => (
                        <Item key={item.key} item={item} />
                      ))}
                    </ul>
                  )}
                  {group.adders.length > 0 && (
                    <>
                      <span className={FORM_CONTROLS_LABEL}>Acrescentar no {group.title}</span>
                      <div className={HOMEBREW_GROUP_ADDERS}>
                        {group.adders.map((adder) => (
                          <button
                            key={adder.label}
                            type="button"
                            className={HOMEBREW_GROUP_ADDER}
                            onClick={adder.onAdd}
                          >
                            {adder.label}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
