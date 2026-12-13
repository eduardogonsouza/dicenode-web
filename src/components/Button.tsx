import type { ButtonHTMLAttributes, Ref } from "react";
import styles from "@/styles/components.module.scss";

export type ButtonTone = "primary" | "secondary" | "ghost" | "live" | "danger";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: ButtonTone;
  ref?: Ref<HTMLButtonElement>;
}
const NARROW = "max-xs:py-1.5 max-xs:leading-[1.3] max-xs:whitespace-normal";

const TONE_CLASS = {
  primary: styles.buttonPrimary,
  secondary: styles.buttonSecondary,
  ghost: styles.buttonGhost,
  live: styles.buttonLive,
  danger: styles.buttonDanger,
} satisfies Record<ButtonTone, string | undefined>;

export function buttonClass(tone: ButtonTone = "secondary", className?: string) {
  return [styles.button, NARROW, TONE_CLASS[tone], className].filter(Boolean).join(" ");
}

export function Button({ tone = "secondary", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClass(tone, className)} {...props} />;
}
