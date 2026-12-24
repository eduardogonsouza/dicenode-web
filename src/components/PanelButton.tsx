import type { ComponentProps } from "react";

interface PanelButtonProps extends ComponentProps<"button"> {
  secondary?: boolean;
  tall?: boolean;
}

export function PanelButton({ secondary = false, tall = false, ...props }: PanelButtonProps) {
  return (
    <button
      className={[
        "flex-none [font:600_var(--text-sm)/1_var(--font-sans)] border rounded-md cursor-pointer disabled:cursor-not-allowed disabled:text-(--disabled-text) disabled:bg-(--disabled-bg) disabled:border-transparent focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2",
        secondary
          ? "text-text bg-raised border-line-strong hover:not-disabled:bg-hover-raised hover:not-disabled:border-muted"
          : "text-on-brand bg-brand border-transparent hover:not-disabled:bg-brand-dark",
        tall
          ? "inline-flex items-center justify-center gap-1.5 h-9 px-2 whitespace-nowrap [&_svg]:size-4"
          : "h-[30px] px-3 pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']",
      ].join(" ")}
      {...props}
    />
  );
}
