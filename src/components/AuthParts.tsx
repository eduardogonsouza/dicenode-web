import type { ReactNode } from "react";

export function AuthDivider({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-3 [font:600_var(--text-xs)/1_var(--font-sans)] text-muted before:flex-1 before:border-t before:border-solid before:border-line after:flex-1 after:border-t after:border-solid after:border-line">
      {children}
    </p>
  );
}
