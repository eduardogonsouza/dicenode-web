import type { ComponentProps, HTMLAttributes } from "react";

export function BrewTitle({ children, ...props }: Omit<ComponentProps<"h2">, "className">) {
  return (
    <h2
      {...props}
      className="min-w-0 m-0 [font:700_var(--text-xl)/1.25_var(--font-sans)] text-balance wrap-anywhere text-text"
    >
      {children}
    </h2>
  );
}

interface BrewNoteProps extends HTMLAttributes<HTMLElement> {
  as?: "p" | "span";
}

export function BrewNote({ as: Tag = "span", className = "", ...props }: BrewNoteProps) {
  return (
    <Tag
      className={`m-0 [font:500_var(--text-md)/1.35_var(--font-sans)] text-muted ${className}`}
      {...props}
    />
  );
}
