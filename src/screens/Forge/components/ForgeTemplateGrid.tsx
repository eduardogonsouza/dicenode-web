import { IconPencil } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useTemplateThumbnail } from "@/hooks/forge/useTemplateThumbnail";
import { categoryLabel, describeTemplate, forgeEditorPath } from "@/utils/forge/templates";
import type { ForgeTemplate } from "@/types/forge";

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

const isSheet = ({ w, h }: ForgeTemplate) => h / w >= 1 && h / w <= 1.6;

function TemplateCard({ template, campaignId }: { template: ForgeTemplate; campaignId: string }) {
  const { ref, seen } = useSeen<HTMLLIElement>();
  const thumbnail = useTemplateThumbnail(template, seen);
  return (
    <li ref={ref}>
      <Link
        to={forgeEditorPath(campaignId, { templateId: template.id })}
        className="group block text-text no-underline focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:4px]"
      >
        <span
          className="relative block aspect-[4/4.6] overflow-hidden bg-surface rounded-xs [box-shadow:var(--shadow-md),0_0_0_1px_var(--line)] [transition:background-color_var(--duration-state)_var(--ease-out)] not-data-sheet:p-2.5 [&_img]:block [&_img]:size-full data-sheet:[&_img]:object-cover data-sheet:[&_img]:object-[center_25%] not-data-sheet:[&_img]:object-contain [@media(hover:hover)]:group-hover:not-data-loading:bg-bg motion-safe:data-loading:animate-forge-template-shimmer data-loading:[background:linear-gradient(100deg,transparent_30%,color-mix(in_srgb,var(--surface)_70%,transparent)_50%,transparent_70%)_0_0/200%_100%_var(--raised)] motion-reduce:data-loading:animate-none"
          data-sheet={isSheet(template) || undefined}
          data-loading={thumbnail ? undefined : ""}
        >
          {thumbnail && <img src={thumbnail} alt="" />}
          <span className="absolute bottom-3.5 left-1/2 hidden items-center gap-2 py-2.5 px-3.5 [font:600_var(--text-sm)/1_var(--font-sans)] text-on-brand whitespace-nowrap bg-brand rounded-md opacity-0 -translate-x-1/2 [transition:opacity_var(--duration-state)_var(--ease-out)] group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:hover)]:flex [&_svg]:size-4">
            <IconPencil aria-hidden="true" />
            Usar este
          </span>
        </span>
        <span className="grid gap-[3px] pt-3 [&_b]:[font:600_var(--text-md)/1.35_var(--font-sans)] [&_b]:truncate [&_small]:[font:400_var(--text-sm)/1.35_var(--font-sans)] [&_small]:text-muted [&_small]:truncate">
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
    <ul
      className="grid grid-cols-2 gap-x-3.5 gap-y-5 m-0 p-0 list-none md:grid-cols-[repeat(auto-fill,minmax(230px,1fr))] md:gap-x-5 md:gap-y-7"
      aria-label="Modelos"
    >
      {templates.map((template) => (
        <TemplateCard key={template.id} template={template} campaignId={campaignId} />
      ))}
    </ul>
  );
}
