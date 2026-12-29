import type { ComponentProps } from "react";

export function StepButton(props: Omit<ComponentProps<"button">, "type" | "className">) {
  return (
    <button
      type="button"
      className="flex-none grid place-items-center size-8.5 max-md:size-11 pointer-coarse:size-11 p-0 [font:400_var(--text-lg)/1_var(--font-stencil)] text-text border rounded-sm not-enabled:hover:bg-raised not-hover:bg-raised enabled:hover:bg-hover-raised not-hover:border-line-strong enabled:hover:border-muted not-enabled:border-line-strong disabled:opacity-35 disabled:cursor-default enabled:cursor-pointer touch-manipulation focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 [&_svg]:size-[18px]"
      {...props}
    />
  );
}
