import type { HTMLAttributes, ReactNode, ComponentProps } from "react";

interface PanelErrorProps extends HTMLAttributes<HTMLElement> {
  as?: "p" | "span" | "div";
}

export function PanelError({ as: Box = "p", className, ...props }: PanelErrorProps) {
  return (
    <Box
      className={[
        "flex basis-full items-baseline gap-2 m-0 [font:700_var(--text-lg)/1.45_var(--font-sans)] text-text before:content-['!'_/_''] before:flex-none before:grid before:place-items-center before:size-[18px] before:[font:800_var(--text-xs)/1_var(--font-sans)] before:text-bg before:bg-text",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}

export function PanelTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="mt-0 mx-0 mb-0.5 [font:600_var(--text-xs)/24px_var(--font-sans)] border-b border-line-strong">
      {children}
    </h3>
  );
}

export function PanelNote({ children, ...props }: ComponentProps<"p">) {
  return (
    <p
      className="m-0 max-w-[64ch] [font:500_var(--text-md)/1.45_var(--font-sans)] text-muted"
      {...props}
    >
      {children}
    </p>
  );
}
