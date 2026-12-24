import type { ReactNode, ComponentProps } from "react";

export function ArchivePortraitPlate({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg grid place-items-center h-[176px] bg-bg [background-image:linear-gradient(color-mix(in_srgb,var(--line-strong)_20%,transparent)_1px,transparent_1px),linear-gradient(90deg,color-mix(in_srgb,var(--line-strong)_20%,transparent)_1px,transparent_1px)] [background-size:44px_44px] [background-position:center]">
      {children}
    </div>
  );
}

export function ArchiveSectionTitle({ children, ...props }: ComponentProps<"h3">) {
  return (
    <h3
      className="m-0 pb-1.5 [font:700_var(--text-lg)/1.3_var(--font-sans)] text-text [border-bottom:1px_solid_var(--line)]"
      {...props}
    >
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

export function ArchiveInkButton({ children, ...props }: ComponentProps<"button">) {
  return (
    <button
      className="justify-self-start h-7 py-0 px-2.5 [font:600_var(--text-xs)/1_var(--font-sans)] text-on-brand bg-brand border-0 hover:not-disabled:bg-brand-dark disabled:text-muted disabled:bg-raised focus-visible:outline-brand"
      {...props}
    >
      {children}
    </button>
  );
}

export function ArchiveGroupTitle({ children, ...props }: ComponentProps<"h2">) {
  return (
    <h2
      className="flex items-center gap-2 m-[0_0_12px] [font:600_var(--text-xs)/1.2_var(--font-sans)] text-text data-element:[color:color-mix(in_oklab,var(--element)_50%,var(--text))]"
      {...props}
    >
      {children}
    </h2>
  );
}
