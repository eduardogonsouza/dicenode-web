import type { ButtonHTMLAttributes } from "react";
import styles from "./components.module.scss";

type ButtonTone = "plain" | "live" | "ink" | "outline";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: ButtonTone;
}

export function buttonClass(tone: ButtonTone = "plain", className?: string) {
  return [styles.button, styles[tone], className].filter(Boolean).join(" ");
}

export function Button({ tone = "plain", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClass(tone, className)} {...props} />;
}
