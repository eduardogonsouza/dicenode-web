import type { ButtonHTMLAttributes } from "react";
import styles from "./TextButton.module.css";

type TextTone = "ink" | "manila";

interface TextButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: TextTone;
}

export function textButtonClass(tone: TextTone = "ink", className?: string) {
  return [styles.text, styles[tone], className].filter(Boolean).join(" ");
}

export function TextButton({ tone, className, type = "button", ...props }: TextButtonProps) {
  return <button type={type} className={textButtonClass(tone, className)} {...props} />;
}
