import type { ButtonHTMLAttributes, Ref } from "react";

export type ButtonTone = "primary" | "secondary" | "ghost" | "live" | "danger";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: ButtonTone;
  ref?: Ref<HTMLButtonElement>;
}

const TONE_CLASS = {
  primary:
    "[&:is(:disabled,[aria-disabled=true])]:cursor-not-allowed [&:is(:disabled,[aria-disabled=true])]:[color:var(--disabled-text)] [&:is(:disabled,[aria-disabled=true])]:border-line [&:is(:disabled,[aria-disabled=true])]:shadow-none [:where(&)]:no-underline [&:is(:disabled,[aria-disabled=true])]:[background:var(--disabled-bg)] [:where(&)]:text-on-brand [:where(&)]:bg-brand [:where(&)]:border-transparent hover:not-disabled:not-aria-disabled:bg-brand-dark",
  secondary:
    "[&:is(:disabled,[aria-disabled=true])]:cursor-not-allowed [&:is(:disabled,[aria-disabled=true])]:[color:var(--disabled-text)] [&:is(:disabled,[aria-disabled=true])]:border-line [&:is(:disabled,[aria-disabled=true])]:shadow-none [:where(&)]:no-underline [&:is(:disabled,[aria-disabled=true])]:[background:var(--disabled-bg)] [:where(&)]:text-text [:where(&)]:bg-raised [:where(&)]:border-line-strong hover:not-disabled:not-aria-disabled:bg-hover-raised hover:not-disabled:not-aria-disabled:border-muted",
  ghost:
    "[&:is(:disabled,[aria-disabled=true])]:cursor-not-allowed [&:is(:disabled,[aria-disabled=true])]:[color:var(--disabled-text)] [&:is(:disabled,[aria-disabled=true])]:border-transparent [&:is(:disabled,[aria-disabled=true])]:shadow-none [&:is(:disabled,[aria-disabled=true])]:[background:none] [:where(&)]:text-text [:where(&)]:bg-transparent [:where(&)]:border-transparent [:where(&)]:underline [:where(&)]:[text-decoration-color:var(--line-strong)] [:where(&)]:[text-decoration-thickness:1px] [:where(&)]:[text-underline-offset:4px] hover:not-disabled:not-aria-disabled:bg-hover hover:not-disabled:not-aria-disabled:[text-decoration-color:var(--brand-ink)] [&:is(:disabled,[aria-disabled=true])]:[text-decoration-color:transparent]",
  live: "[:where(&)]:no-underline [:where(&)]:[color:var(--live-soft)] [:where(&)]:bg-raised [:where(&)]:border-live hover:not-disabled:not-aria-disabled:text-on-brand hover:not-disabled:not-aria-disabled:[background:color-mix(in_srgb,black_20%,var(--live))] aria-disabled:cursor-default aria-disabled:text-on-brand aria-disabled:bg-live aria-disabled:before:content-[''] aria-disabled:before:size-[7px] aria-disabled:before:rounded-full aria-disabled:before:bg-on-brand disabled:not-aria-disabled:cursor-not-allowed disabled:not-aria-disabled:[color:var(--disabled-text)] disabled:not-aria-disabled:[background:var(--disabled-bg)] disabled:not-aria-disabled:border-transparent",
  danger:
    "[&:is(:disabled,[aria-disabled=true])]:cursor-not-allowed [&:is(:disabled,[aria-disabled=true])]:[color:var(--disabled-text)] [&:is(:disabled,[aria-disabled=true])]:border-transparent [&:is(:disabled,[aria-disabled=true])]:shadow-none [:where(&)]:no-underline [&:is(:disabled,[aria-disabled=true])]:[background:var(--disabled-bg)] [:where(&)]:text-danger [:where(&)]:bg-transparent [:where(&)]:border-line-strong hover:not-disabled:not-aria-disabled:bg-hover",
} satisfies Record<ButtonTone, string | undefined>;

export function buttonClass(tone: ButtonTone = "secondary", className?: string) {
  return [
    "[:where(&)]:inline-flex [:where(&)]:items-center [:where(&)]:justify-center [:where(&)]:gap-2 [:where(&)]:min-h-[max(40px,var(--control-height,0px))] [:where(&)]:py-0 [:where(&)]:px-4 [:where(&)]:[font:600_var(--text-md)/1_var(--font-sans)] [:where(&)]:whitespace-nowrap [:where(&)]:border [:where(&)]:border-solid [:where(&)]:rounded-md [:where(&)]:cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out),box-shadow_var(--duration-state)_var(--ease-out)] [:where(&)_svg]:size-[1.3em] [&_svg]:flex-none focus-visible:[outline:2px_solid_var(--brand)] [:where(&)]:focus-visible:outline-offset-2",
    "max-xs:py-1.5 max-xs:leading-[1.3] max-xs:whitespace-normal",
    TONE_CLASS[tone],
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export function Button({ tone = "secondary", className, type = "button", ...props }: ButtonProps) {
  return (
    <button type={type} className={buttonClass(tone, className)} data-text-button {...props} />
  );
}
