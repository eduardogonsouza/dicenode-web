import type { ButtonHTMLAttributes } from "react";
import styles from "./components.module.scss";

type TextTone = "ink" | "manila";

interface TextButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: TextTone;
}

export function textButtonClass(tone: TextTone = "ink", className?: string) {
  return [styles.textButtonText, styles[tone], className].filter(Boolean).join(" ");
}

export function TextButton({ tone, className, type = "button", ...props }: TextButtonProps) {
  return <button type={type} className={textButtonClass(tone, className)} {...props} />;
}
