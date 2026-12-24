import type { ComponentProps } from "react";

export function ProfileLabel({ children, ...props }: ComponentProps<"span">) {
  return (
    <span
      className="flex gap-1.5 items-center mb-1 [font:600_var(--text-xs)/1.3_var(--font-sans)] text-muted data-plain:[font:700_var(--text-sm)/1.3_var(--font-sans)] data-plain:[letter-spacing:0] data-plain:normal-case [&_svg]:w-[15px] [&_svg]:h-[15px] [&_svg]:flex-none"
      {...props}
    >
      {children}
    </span>
  );
}
