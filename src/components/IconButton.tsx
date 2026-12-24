import type { ButtonHTMLAttributes, ComponentProps } from "react";
import { Tooltip } from "./Tooltip";

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> {
  label: string;
}

export function SquareButton({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      className={[
        "[:where(&)]:grid [:where(&)]:flex-none [:where(&)]:place-items-center [:where(&)]:w-[var(--control-height,32px)] [:where(&)]:h-[var(--control-height,32px)] [:where(&)]:p-0 [:where(&)]:text-text [:where(&)]:bg-raised [:where(&)]:border [:where(&)]:border-solid [:where(&)]:border-line-strong [:where(&)]:rounded-sm [:where(&)]:cursor-pointer [:where(&)]:[transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] hover:not-disabled:bg-hover-raised hover:not-disabled:border-muted disabled:cursor-not-allowed [:where(&)]:disabled:[color:var(--disabled-text)] disabled:[background:var(--disabled-bg)] disabled:[border-color:transparent] focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px] [:where(&)_svg]:w-4 [:where(&)_svg]:h-4",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}

export function IconButton({ label, className, type = "button", ...props }: IconButtonProps) {
  return (
    <Tooltip label={label}>
      <SquareButton type={type} aria-label={label} className={className} {...props} />
    </Tooltip>
  );
}
