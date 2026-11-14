import type { ReactNode } from "react";
import sheet from "@/components/components.module.scss";

export function SheetSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h3 className={sheet.sheetSectionTitle}>{title}</h3>
      {children}
    </section>
  );
}
