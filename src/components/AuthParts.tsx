import type { ReactNode } from "react";

export function AuthDivider({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 [font:400_var(--text-sm)/1.45_var(--font-sans)] text-center text-muted">
      {children}
    </p>
  );
}
