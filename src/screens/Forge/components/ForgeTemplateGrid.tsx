import { categoryLabel } from "@/utils/forge/templates";
import type { ForgeTemplate } from "@/types/forge";
import styles from "@/styles/forge.module.scss";

export function ForgeTemplateGrid({ templates }: { templates: readonly ForgeTemplate[] }) {
  return (
    <ul className={styles.forgeGrid} aria-label="Modelos">
      {templates.map((template) => (
        <li
          key={template.id}
          className={styles.forgeTile}
          aria-label={`${template.name}, ${categoryLabel(template.category)}`}
        >
          <span className={styles.forgeTemplate} aria-hidden="true">
            <span className={styles.forgeLook} data-look={template.id} />
            <span className={styles.forgeTileTag}>{categoryLabel(template.category)}</span>
            <span className={styles.forgeTileName}>
              <b>{template.name}</b>
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
