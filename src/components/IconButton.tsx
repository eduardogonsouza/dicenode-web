import type { ButtonHTMLAttributes } from "react";
import { Tooltip } from "./Tooltip";
import { ICON_BUTTON_ICON } from "@/components/controlClasses";

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> {
  label: string;
}

export function IconButton({ label, className, type = "button", ...props }: IconButtonProps) {
  return (
    <Tooltip label={label}>
      <button
        type={type}
        aria-label={label}
        className={[ICON_BUTTON_ICON, className].filter(Boolean).join(" ")}
        {...props}
      />
    </Tooltip>
  );
}
