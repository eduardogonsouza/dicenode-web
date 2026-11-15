import { IconChevronDown, IconMinus, IconPencil, IconPlus, IconTrash } from "@tabler/icons-react";
import { IconButton } from "@/components/IconButton";
import styles from "../../pages.module.scss";
import field from "@/components/components.module.scss";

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
    <li className={styles.homebrewGroupItem}>
      <div className={styles.homebrewGroupItemHead}>
        <span className={styles.homebrewGroupMove}>
          <IconButton
            label={`Mover ${item.name} para antes`}
            disabled={!item.earlier}
            onClick={() => item.earlier?.()}
          >
            <IconMinus aria-hidden="true" />
          </IconButton>
          <span className={styles.homebrewGroupWhere}>{item.where}</span>
          <IconButton
            label={`Mover ${item.name} para depois`}
            disabled={!item.later}
            onClick={() => item.later?.()}
          >
            <IconPlus aria-hidden="true" />
          </IconButton>
        </span>
        <span className={styles.homebrewGroupName}>{item.name}</span>
        <span className={styles.homebrewGroupKind}>{item.kind}</span>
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
        <div className={styles.homebrewGroupEdit}>
          <input
            aria-label={`Nome de ${item.name}`}
            className={field.formControlsInput}
            value={item.name}
            onChange={(event) => item.edit?.onName(event.target.value)}
          />
          <textarea
            aria-label={`O que ${item.name} faz`}
            className={field.formControlsInput}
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
    <section className={styles.homebrewGroups} aria-label={title}>
      <span className={field.formControlsLabel}>{title}</span>
      <ol className={styles.homebrewGroupList}>
        {groups.map((group) => {
          const isOpen = group.key === open;
          return (
            <li key={group.key} className={styles.homebrewGroup} data-open={isOpen || undefined}>
              <button
                type="button"
                className={styles.homebrewGroupHead}
                aria-expanded={isOpen}
                onClick={() => onOpen(isOpen ? null : group.key)}
              >
                <span className={styles.homebrewGroupTitle}>{group.title}</span>
                {!isOpen && (
                  <span className={styles.homebrewGroupSummary}>
                    {group.items.map((item) => item.name).join(" · ") || "nada"}
                  </span>
                )}
                <IconChevronDown aria-hidden="true" />
              </button>
              {isOpen && (
                <div className={styles.homebrewGroupBody}>
                  {group.items.length > 0 && (
                    <ul className={styles.homebrewGroupItems}>
                      {group.items.map((item) => (
                        <Item key={item.key} item={item} />
                      ))}
                    </ul>
                  )}
                  {group.adders.length > 0 && (
                    <>
                      <span className={field.formControlsLabel}>Acrescentar no {group.title}</span>
                      <div className={styles.homebrewGroupAdders}>
                        {group.adders.map((adder) => (
                          <button
                            key={adder.label}
                            type="button"
                            className={styles.homebrewGroupAdder}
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
