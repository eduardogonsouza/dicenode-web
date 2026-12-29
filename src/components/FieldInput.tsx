import type { ComponentProps } from "react";

export function FieldInput({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={[
        "[:where(&)]:[font:500_var(--text-lg)/1.5_var(--font-sans)] [:where(&)]:text-text [:where(&)]:bg-bg [:where(&)]:border [:where(&)]:border-solid [:where(&)]:border-line-strong [:where(&)]:rounded-md caret-brand [transition:border-color_var(--duration-state)_var(--ease-out),background-color_var(--duration-state)_var(--ease-out)] placeholder:text-muted [:where(&:enabled:not(:focus-visible,[readonly]))]:hover:bg-[#000] [:where(&:enabled:not(:focus-visible,[readonly]))]:hover:border-muted [:where(&)]:focus-visible:border-transparent focus-visible:[outline:2px_solid_var(--brand)] [:where(&)]:focus-visible:outline-offset-1 disabled:cursor-not-allowed disabled:text-[color:var(--disabled-text)] disabled:bg-[var(--disabled-bg)] disabled:border-transparent",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}

export function FieldTextarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={[
        "[:where(&)]:[font:500_var(--text-lg)/1.5_var(--font-sans)] [:where(&)]:text-text [:where(&)]:bg-bg [:where(&)]:border [:where(&)]:border-solid [:where(&)]:border-line-strong [:where(&)]:rounded-md caret-brand [transition:border-color_var(--duration-state)_var(--ease-out),background-color_var(--duration-state)_var(--ease-out)] placeholder:text-muted [:where(&:enabled:not(:focus-visible,[readonly]))]:hover:bg-[#000] [:where(&:enabled:not(:focus-visible,[readonly]))]:hover:border-muted [:where(&)]:focus-visible:border-transparent focus-visible:[outline:2px_solid_var(--brand)] [:where(&)]:focus-visible:outline-offset-1 disabled:cursor-not-allowed disabled:text-[color:var(--disabled-text)] disabled:bg-[var(--disabled-bg)] disabled:border-transparent",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}
