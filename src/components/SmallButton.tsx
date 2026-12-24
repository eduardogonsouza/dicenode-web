import type { ComponentProps } from "react";
import { Button } from "@/components/Button";

export function SmallButton(props: Omit<ComponentProps<typeof Button>, "className">) {
  return (
    <Button
      {...props}
      className="justify-self-start min-h-8 pointer-coarse:min-h-11 px-3 text-[length:var(--text-sm)] leading-[1.35] rounded-sm [&_svg]:size-[17px] aria-pressed:not-hover:bg-brand-soft aria-pressed:shadow-[inset_0_0_0_1px_var(--brand)] [&[aria-pressed=true]_svg]:text-brand-ink"
    />
  );
}
