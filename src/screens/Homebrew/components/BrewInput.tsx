import type { ComponentProps } from "react";
import { FieldInput } from "@/components/FieldInput";

export function BrewInput(props: Omit<ComponentProps<"input">, "className">) {
  return (
    <FieldInput
      className="w-full min-h-[max(40px,var(--control-height,0px))] py-0 px-3 leading-[1.35] max-md:min-h-[54px] not-hover:not-focus-visible:border-line-strong not-hover:not-focus-visible:aria-invalid:border-brand"
      autoComplete="off"
      enterKeyHint="done"
      {...props}
    />
  );
}
