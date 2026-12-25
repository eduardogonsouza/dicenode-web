import type { ReactNode } from "react";

interface SettingRowProps {
  name: string;
  detail?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
}

export function SettingRow({ name, detail, icon, action, children }: SettingRowProps) {
  return (
    <li className="grid gap-3 py-3.5 border-t border-line">
      <div className="flex flex-wrap items-center gap-3 md:gap-x-5">
        {icon}
        <span className="grid flex-1 gap-0.5 min-w-0 md:basis-32">
          <strong className="[font:700_var(--text-lg)/1.35_var(--font-sans)] text-text">
            {name}
          </strong>
          {detail && (
            <span className="[font:400_var(--text-sm)/1.45_var(--font-sans)] text-muted wrap-anywhere">
              {detail}
            </span>
          )}
        </span>
        {action}
      </div>
      {children}
    </li>
  );
}
