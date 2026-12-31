import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Tags } from "@/components/Tags";
import { useSheetScale } from "@/utils/characters/sheetScale";

interface ReadingArticleProps {
  name: string;
  category: string;
  image?: ReactNode;
  line?: ReactNode;
  mark?: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
  source?: string;
}

export function ReadingArticle({
  name,
  category,
  image,
  line,
  mark,
  children,
  actions,
  source,
}: ReadingArticleProps) {
  const scale = useSheetScale();
  return (
    <motion.article
      data-catalog-reading=""
      className="rounded-lg [container:reading/inline-size] grid [flex:1_0_auto] content-start gap-5.5 p-[24px_28px_20px] text-text bg-surface border border-line [&_a]:text-text [&_a]:[text-decoration-thickness:1px] [&_a]:[text-underline-offset:3px] [&_a:focus-visible]:[outline:2px_solid_var(--brand)] [&_a:focus-visible]:[outline-offset:2px] [&_summary:focus-visible]:[outline:2px_solid_var(--brand)] [&_summary:focus-visible]:[outline-offset:2px] [@media(hover:hover)]:[&_a:hover]:[text-decoration-thickness:2px] max-[801px]:p-[20px_16px_16px]"
      style={{ zoom: scale }}
      aria-label={name}
      initial={{ opacity: 0, y: 14, rotate: -0.5 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 30 }}
    >
      <header className="grid gap-1.5">
        {image}
        <Tags label="Categoria" items={[{ label: category }]} />
        <h2 className="mt-1 mb-0 [font:700_var(--text-pool)/1.2_var(--font-sans)] tracking-[-0.01em] wrap-anywhere">
          {name}
        </h2>
        {line && (
          <p className="m-0 [font:500_var(--text-md)/1.4_var(--font-sans)] text-muted">{line}</p>
        )}
        {mark}
      </header>
      {children}
      {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
      {source && (
        <p
          data-catalog-source=""
          className="m-0 pt-2.5 [font:400_var(--text-xs)/1.4_var(--font-sans)] text-muted [border-top:1px_solid_var(--line)]"
        >
          {source}
        </p>
      )}
    </motion.article>
  );
}
