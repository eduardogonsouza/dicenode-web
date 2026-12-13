import type { ButtonHTMLAttributes } from "react";
import styles from "@/styles/components.module.scss";

const TONES = { ink: styles.textButtonInk, manila: styles.textButtonManila };

type TextTone = keyof typeof TONES;

interface TextButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: TextTone;
}

export function textButtonClass(tone: TextTone = "ink", className?: string) {
  return [styles.textButtonText, "pointer-coarse:min-h-11", TONES[tone], className]
    .filter(Boolean)
    .join(" ");
}

export function TextButton({ tone, className, type = "button", ...props }: TextButtonProps) {
  return <button type={type} className={textButtonClass(tone, className)} {...props} />;
}
