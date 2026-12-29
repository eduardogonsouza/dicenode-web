import type { ComponentProps } from "react";

interface WrappingLineProps extends Omit<ComponentProps<"textarea">, "onChange" | "rows"> {
  onText: (text: string) => void;
}

export function WrappingLine({ onText, ...props }: WrappingLineProps) {
  return (
    <textarea
      className="block min-h-0 field-sizing-content resize-none wrap-break-word"
      rows={1}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.preventDefault();
      }}
      onChange={(event) => onText(event.currentTarget.value.replace(/\s*\n\s*/g, " "))}
      {...props}
    />
  );
}
