import { useId, type ReactNode } from "react";

interface CampaignPanelProps {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}

export function CampaignPanel({ title, action, children }: CampaignPanelProps) {
  const id = useId();
  return (
    <section
      className="min-w-0 p-4 text-text bg-surface border border-line rounded-lg"
      aria-labelledby={id}
    >
      <header className="flex items-center justify-between gap-3 min-h-8 mb-3 pb-3 border-b border-line">
        <h2 id={id} className="m-0 [font:700_var(--text-xl)/1.25_var(--font-sans)]">
          {title}
        </h2>
        {action}
      </header>
      {children}
    </section>
  );
}
