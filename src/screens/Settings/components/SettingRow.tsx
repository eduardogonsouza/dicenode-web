import type { ReactNode } from "react";

interface SettingRowProps {
  name: string;
  icon?: ReactNode;
  value?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
}

export function SettingRow({ name, icon, value, action, children }: SettingRowProps) {
  const head = (
    <>
      <span className="grid flex-auto gap-0.5 min-w-0">
        <span className="inline-flex items-center gap-1.5 [font:600_var(--text-xs)/1.3_var(--font-sans)] text-muted">
          {icon}
          {name}
        </span>
        {value && (
          <span className="flex flex-wrap items-center gap-2 [font:500_var(--text-control)/1.4_var(--font-sans)] text-text wrap-anywhere">
            {value}
          </span>
        )}
      </span>
      {action && (
        <span className="[font:700_var(--text-md)/1.3_var(--font-sans)] text-text underline [text-underline-offset:3px]">
          {action}
        </span>
      )}
    </>
  );
  if (!children) {
    return (
      <li className="[border-bottom:1px_solid_var(--line)] last:[border-bottom:none]">
        <div className="[details[open]>&]:[border-bottom:1px_dashed_var(--line)] flex flex-wrap items-center justify-between gap-[8px_16px] py-3 px-0">
          {head}
        </div>
      </li>
    );
  }
  return (
    <li className="[border-bottom:1px_solid_var(--line)] last:[border-bottom:none]">
      <details>
        <summary className="[details[open]>&]:[border-bottom:1px_dashed_var(--line)] flex flex-wrap items-center justify-between gap-[8px_16px] py-3 -mx-2 px-2 list-none [&::-webkit-details-marker]:hidden rounded-sm cursor-pointer [@media(hover:hover)]:hover:bg-hover">
          {head}
        </summary>
        <div className="p-[14px_0_18px] [&_form_[data-text-button][type=submit]]:justify-self-start">
          {children}
        </div>
      </details>
    </li>
  );
}
