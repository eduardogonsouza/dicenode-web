import { Link } from "react-router";
import { useTemplateThumbnail } from "@/hooks/forge/useTemplateThumbnail";
import { categoryLabel, describeTemplate, forgeEditorPath } from "@/utils/forge/templates";
import type { ForgeTemplate } from "@/types/forge";
import styles from "@/styles/forge.module.scss";

function TemplateCard({ template, campaignId }: { template: ForgeTemplate; campaignId: string }) {
  const thumbnail = useTemplateThumbnail(template);
  return (
    <li className={styles.forgeMasonryItem}>
      <Link
        to={forgeEditorPath(campaignId, { templateId: template.id })}
        className={styles.forgeTemplateCard}
      >
        <span
          className={styles.forgeTemplateThumb}
          style={{ aspectRatio: `${template.w} / ${template.h}` }}
          data-loading={thumbnail ? undefined : ""}
        >
          {thumbnail && <img src={thumbnail} alt="" />}
        </span>
        <span className={styles.forgeTemplateText}>
          <b>{template.name}</b>
          <small>
            {categoryLabel(template.category)} · {describeTemplate(template)}
          </small>
        </span>
      </Link>
    </li>
  );
}

export function ForgeTemplateGrid({
  templates,
  campaignId,
}: {
  templates: readonly ForgeTemplate[];
  campaignId: string;
}) {
  return (
    <ul className={styles.forgeMasonry} aria-label="Modelos">
      {templates.map((template) => (
        <TemplateCard key={template.id} template={template} campaignId={campaignId} />
      ))}
    </ul>
  );
}
