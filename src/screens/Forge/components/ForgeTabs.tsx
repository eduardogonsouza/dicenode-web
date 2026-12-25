import { Link } from "react-router";
import { forgePagePath, forgeTemplatesPath } from "@/utils/forge/templates";

export function ForgeTabs({
  campaignId,
  current,
}: {
  campaignId: string;
  current: "documentos" | "modelos";
}) {
  const tabs = [
    { id: "documentos", label: "Meus documentos", to: forgePagePath(campaignId) },
    { id: "modelos", label: "Modelos", to: forgeTemplatesPath(campaignId) },
  ];
  return (
    <nav
      className="inline-flex gap-0.5 p-[3px] max-md:basis-full bg-bg border border-line rounded-md"
      aria-label="Forja"
    >
      {tabs.map(({ id, label, to }) => (
        <Link
          key={id}
          to={to}
          aria-current={id === current ? "page" : undefined}
          className="inline-flex max-md:flex-1 items-center justify-center min-h-8 pointer-coarse:min-h-11 px-3 [font:600_var(--text-md)/1.35_var(--font-sans)] whitespace-nowrap no-underline rounded-sm [transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] not-aria-[current=page]:text-muted not-aria-[current=page]:hover:text-text not-aria-[current=page]:hover:bg-hover aria-[current=page]:text-text aria-[current=page]:bg-brand-soft aria-[current=page]:shadow-[inset_0_0_0_1px_var(--brand)] focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-1"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
