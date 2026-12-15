import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useTemplateThumbnail } from "@/hooks/forge/useTemplateThumbnail";
import { categoryLabel, describeTemplate, forgeEditorPath } from "@/utils/forge/templates";
import type { ForgeTemplate } from "@/types/forge";
import styles from "@/styles/forge.module.scss";

function useSeen<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || seen) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setSeen(true);
      },
      { rootMargin: "400px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [seen]);
  return { ref, seen };
}

function TemplateCard({ template, campaignId }: { template: ForgeTemplate; campaignId: string }) {
  const { ref, seen } = useSeen<HTMLLIElement>();
  const thumbnail = useTemplateThumbnail(template, seen);
  return (
    <li ref={ref} className={styles.forgeMasonryItem}>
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
    <ul className={`${styles.forgeMasonry} max-md:columns-2 max-md:gap-x-3`} aria-label="Modelos">
      {templates.map((template) => (
        <TemplateCard key={template.id} template={template} campaignId={campaignId} />
      ))}
    </ul>
  );
}
