import type { ButtonHTMLAttributes } from "react";
import styles from "./Button.module.css";

type ButtonTone = "plain" | "live";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: ButtonTone;
}

export function Button({ tone = "plain", className, type = "button", ...props }: ButtonProps) {
  const classes = [styles.button, styles[tone], className].filter(Boolean).join(" ");
  return <button type={type} className={classes} {...props} />;
}
