import type { CSSProperties } from "react";

export function ColorDot({ color }: { color: string | undefined }) {
  if (!color) return null;
  return (
    <span
      className="flex-none size-2 rounded-full bg-[var(--dot)] in-data-ahead:opacity-50"
      style={{ "--dot": color } as CSSProperties}
      aria-hidden="true"
    />
  );
}
