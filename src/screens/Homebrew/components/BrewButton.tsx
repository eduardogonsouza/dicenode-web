import type { ComponentProps } from "react";
import { Button } from "@/components/Button";

type BrewButtonProps = ComponentProps<typeof Button>;

export function BrewButton({ className = "", ...props }: BrewButtonProps) {
  return (
    <Button
      className={`leading-[1.35] max-md:max-xs:py-0 max-md:max-xs:leading-[1.35] [&_svg]:size-[1.3em] ${className}`}
      {...props}
    />
  );
}

export function BrewIconButton(props: Omit<BrewButtonProps, "className">) {
  return (
    <BrewButton {...props} className="flex-none w-[max(40px,var(--control-height,0px))] px-0" />
  );
}

export function BrewWideButton({ className = "", ...props }: BrewButtonProps) {
  return (
    <BrewButton
      className={`w-full min-h-11 px-5 text-[length:var(--text-lg)] ${className}`}
      {...props}
    />
  );
}
