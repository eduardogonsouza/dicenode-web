import { IconAlertTriangle, IconInfoCircle, IconRefresh } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Button } from "./Button";

interface NoticeProps {
  children: ReactNode;
  tone?: "status" | "alert";
  onRetry?: () => void;
  actions?: ReactNode;
}

export function Notice({ children, tone, onRetry, actions }: NoticeProps) {
  const Glyph = tone === "alert" ? IconAlertTriangle : IconInfoCircle;
  return (
    <div
      className="flex flex-wrap items-center max-h-fit gap-[var(--space-3)_var(--space-4)] py-[var(--space-3)] px-[var(--space-4)] [font:500_var(--text-md)/1.5_var(--font-sans)] text-text bg-raised border border-solid border-line-strong rounded-md [&_p]:[flex:1_1_32ch] [&_p]:m-0 [&_a]:text-text [&_a]:underline [&_a]:[text-decoration-color:var(--line-strong)] [&_a]:[text-underline-offset:3px] [@media(hover:hover)]:[&_a:hover]:[text-decoration-color:var(--brand-ink)]"
      role={tone}
    >
      <span
        className="grid flex-none place-items-center w-7 h-7 text-brand-ink bg-brand-soft rounded-sm [&_svg]:w-4 [&_svg]:h-4"
        aria-hidden="true"
      >
        <Glyph />
      </span>
      <p>{children}</p>
      {(onRetry || actions) && (
        <div className="flex flex-wrap gap-[var(--space-2)]">
          {onRetry && (
            <Button onClick={onRetry}>
              <IconRefresh aria-hidden="true" />
              Tentar de novo
            </Button>
          )}
          {actions}
        </div>
      )}
    </div>
  );
}
