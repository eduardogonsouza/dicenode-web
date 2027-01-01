import type { ReactNode } from "react";

export function GuideGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid grid-cols-1 gap-2.5 min-w-0" aria-label={title}>
      <h2 className="m-0 [font:700_var(--text-lg)/1.3_var(--font-sans)]">{title}</h2>
      {children}
    </section>
  );
}
