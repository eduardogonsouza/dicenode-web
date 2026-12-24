import type { ComponentProps } from "react";

export function BrewTile({ className = "", ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={`
        border border-solid border-line-strong bg-raised text-text text-left cursor-pointer
        [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)]
        hover:bg-[#000] hover:border-brand disabled:cursor-default
        focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2
        ${className}
      `}
      {...props}
    />
  );
}
