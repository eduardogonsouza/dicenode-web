import type { ButtonHTMLAttributes } from "react";

const TEXT_BUTTON_INK = "text-text";

const TEXT_BUTTON_MANILA = "text-text";

const TEXT_BUTTON_TEXT = [
  "[:where(&)]:inline-flex [:where(&)]:items-center [:where(&)]:gap-[var(--space-1)] [:where(&)]:justify-self-start",
  "[:where(&)]:min-h-7 [:where(&)]:mx-[calc(var(--space-2)_*_-1)] [:where(&)]:py-0 [:where(&)]:px-[var(--space-2)]",
  "[:where(&)]:[font:600_var(--text-sm)/1_var(--font-sans)] [:where(&)]:whitespace-nowrap [:where(&)]:bg-transparent",
  "[:where(&)]:border [:where(&)]:border-solid [:where(&)]:[border-color:transparent] [:where(&)]:rounded-sm",
  "[:where(&)]:cursor-pointer",
  "[:where(&)]:[transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)]",
  "[&_svg]:w-3.5 [&_svg]:h-3.5 [&_svg]:flex-none hover:not-disabled:bg-hover disabled:cursor-not-allowed",
  "disabled:[color:var(--disabled-text)] focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px]",
].join(" ");

const TONES = { ink: TEXT_BUTTON_INK, manila: TEXT_BUTTON_MANILA };

type TextTone = keyof typeof TONES;

interface TextButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: TextTone;
}

export function textButtonClass(tone: TextTone = "ink", className?: string) {
  return [TEXT_BUTTON_TEXT, "pointer-coarse:min-h-11", TONES[tone], className]
    .filter(Boolean)
    .join(" ");
}

export function TextButton({ tone, className, type = "button", ...props }: TextButtonProps) {
  return (
    <button type={type} className={textButtonClass(tone, className)} data-text-button {...props} />
  );
}
