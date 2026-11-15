import type { ButtonHTMLAttributes, Ref } from "react";
import styles from "@/styles/components.module.scss";

type ButtonTone = "plain" | "live" | "ink" | "outline";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: ButtonTone;
  ref?: Ref<HTMLButtonElement>;
}
const TONE_CLASS = {
  plain: styles.buttonPlain,
  live: styles.buttonLive,
  ink: styles.buttonInk,
  outline: styles.buttonOutline,
} satisfies Record<ButtonTone, string | undefined>;

export function buttonClass(tone: ButtonTone = "plain", className?: string) {
  return [styles.button, TONE_CLASS[tone], className].filter(Boolean).join(" ");
}

export function Button({ tone = "plain", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClass(tone, className)} {...props} />;
}
