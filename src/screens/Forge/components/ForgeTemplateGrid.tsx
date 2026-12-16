import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useTemplateThumbnail } from "@/hooks/forge/useTemplateThumbnail";
import { categoryLabel, describeTemplate, forgeEditorPath } from "@/utils/forge/templates";
import type { ForgeTemplate } from "@/types/forge";

const FORGE_MASONRY_ITEM = "mb-4 [break-inside:avoid]";

const FORGE_TEMPLATE_CARD =
  "block text-text no-underline focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:4px] hover:[&_b]:text-text";

const FORGE_TEMPLATE_THUMB = [
  "[@media(hover:hover)]:[[data-forge-template-card]:hover_&]:[transform:translateY(-2px)]",
  "[@media(hover:hover)]:[[data-forge-template-card]:hover_&]:[box-shadow:var(--shadow-lg)] rounded-sm block overflow-hidden",
  "bg-raised [box-shadow:var(--shadow-md)]",
  "[transition:transform_var(--duration-state)_var(--ease-out),box-shadow_var(--duration-state)_var(--ease-out)] [&_img]:block",
  "[&_img]:w-full [&_img]:h-full [&_img]:object-cover motion-safe:data-loading:animate-forge-template-shimmer",
  "data-loading:[background:linear-gradient(100deg,transparent_30%,color-mix(in_srgb,var(--surface)_70%,transparent)_50%,transparent_70%)_0_0/200%_100%_var(--raised)]",
  "motion-reduce:data-loading:animate-none",
].join(" ");

const FORGE_TEMPLATE_TEXT = [
  "grid gap-0.5 p-[10px_2px_0] [&_b]:[font:700_var(--text-lg)/1.25_var(--font-sans)]",
  "[&_b]:[transition:color_var(--duration-state)_var(--ease-out)] [&_small]:[font:400_var(--text-xs)/1.4_var(--font-sans)]",
  "[&_small]:text-muted",
].join(" ");

const FORGE_MASONRY = "[columns:210px] gap-x-4 m-0 p-0 list-none max-md:columns-2 max-md:gap-x-3";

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
    <li ref={ref} className={FORGE_MASONRY_ITEM}>
      <Link
        to={forgeEditorPath(campaignId, { templateId: template.id })}
        data-forge-template-card=""
        className={FORGE_TEMPLATE_CARD}
      >
        <span
          className={FORGE_TEMPLATE_THUMB}
          style={{ aspectRatio: `${template.w} / ${template.h}` }}
          data-loading={thumbnail ? undefined : ""}
        >
          {thumbnail && <img src={thumbnail} alt="" />}
        </span>
        <span className={FORGE_TEMPLATE_TEXT}>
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
    <ul className={FORGE_MASONRY} aria-label="Modelos">
      {templates.map((template) => (
        <TemplateCard key={template.id} template={template} campaignId={campaignId} />
      ))}
    </ul>
  );
}
