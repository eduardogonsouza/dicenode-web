import { Link } from "react-router";

const CRUMBS = [
  "flex flex-wrap items-center gap-[4px_8px] m-0 p-0 list-none [font:600_var(--text-lg)/1.3_var(--font-sans)] [&_li]:inline-flex",
  "[&_li]:items-center [&_li]:gap-2 [&_li+li::before]:[content:'›'] [&_li+li::before]:text-muted [&_a]:inline-flex",
  "[&_a]:items-center [&_a]:min-h-11 [&_a]:text-text [&_a]:[text-decoration-color:var(--line-strong)] [&_a]:underline",
  "[&_a]:[text-underline-offset:4px] [@media(hover:hover)]:[&_a:hover]:[text-decoration-color:var(--brand-ink)]",
  "[@media(hover:hover)]:[&_a:hover]:[text-decoration-thickness:2px] [&_a:focus-visible]:[outline:2px_solid_var(--brand)]",
  "[&_a:focus-visible]:[outline-offset:3px] [&_[aria-current=page]]:m-0",
  "[&_[aria-current=page]]:font-extrabold [&_[aria-current=page]]:text-text",
].join(" ");

export interface Crumb {
  label: string;
  to?: string;
}

interface CrumbsProps {
  items: readonly Crumb[];
  className?: string;
  currentAs?: "span" | "h1";
}

export function Crumbs({ items, className, currentAs: Current = "span" }: CrumbsProps) {
  const lastIndex = items.length - 1;
  return (
    <nav aria-label="Você está em" className={className}>
      <ol className={CRUMBS}>
        {items.map(({ label, to }, index) => (
          <li key={`${index}-${label}`}>
            {index === lastIndex ? (
              <Current aria-current="page">{label}</Current>
            ) : to ? (
              <Link to={to}>{label}</Link>
            ) : (
              label
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
