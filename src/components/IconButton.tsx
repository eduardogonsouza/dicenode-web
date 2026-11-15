import type { ButtonHTMLAttributes } from "react";
import { Tooltip } from "./Tooltip";
import styles from "@/styles/components.module.scss";

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> {
  label: string;
}

export function IconButton({ label, className, type = "button", ...props }: IconButtonProps) {
  return (
    <Tooltip label={label}>
      <button
        type={type}
        aria-label={label}
        className={[styles.iconButtonIcon, className].filter(Boolean).join(" ")}
        {...props}
      />
    </Tooltip>
  );
}
