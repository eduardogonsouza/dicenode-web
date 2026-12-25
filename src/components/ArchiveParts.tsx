import type { ReactNode, ComponentProps } from "react";

export function ArchiveTile({ children }: { children: ReactNode }) {
  return (
    <span className="grid place-items-center size-full overflow-hidden bg-bg [background-image:linear-gradient(color-mix(in_srgb,var(--line-strong)_40%,transparent)_1px,transparent_1px),linear-gradient(90deg,color-mix(in_srgb,var(--line-strong)_40%,transparent)_1px,transparent_1px)] [background-size:28px_28px]">
      {children}
    </span>
  );
}

export function ArchiveSectionTitle({ children, ...props }: ComponentProps<"h3">) {
  return (
    <h3 className="m-0 [font:700_var(--text-control)/1.35_var(--font-sans)] text-text" {...props}>
      {children}
    </h3>
  );
}

export function ArchiveMeta({ children }: { children: ReactNode }) {
  return (
    <p className="flex flex-wrap gap-[4px_14px] m-0 [font:400_var(--text-sm)/26px_var(--font-sans)] text-muted">
      {children}
    </p>
  );
}
