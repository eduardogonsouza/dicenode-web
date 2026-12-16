import type { ReactNode } from "react";

const SETTINGS_ROW_TEXT = "grid flex-auto gap-0.5 min-w-0";

const SETTINGS_ROW_NAME =
  "inline-flex items-center gap-1.5 [font:600_var(--text-xs)/1.3_var(--font-sans)] text-muted";

const SETTINGS_ROW_VALUE =
  "flex flex-wrap items-center gap-2 [font:500_var(--text-control)/1.4_var(--font-sans)] text-text wrap-anywhere";

const SETTINGS_ROW_ACTION =
  "[font:700_var(--text-md)/1.3_var(--font-sans)] text-text underline [text-underline-offset:3px]";

const SETTINGS_ROW = "[border-bottom:1px_solid_var(--line)] last:[border-bottom:none]";

const SETTINGS_ROW_HEAD_BASE =
  "[details[open]>&]:[border-bottom:1px_dashed_var(--line)] flex flex-wrap items-center justify-between gap-[8px_16px] py-3";

const SETTINGS_ROW_DIV = `${SETTINGS_ROW_HEAD_BASE} px-0`;

const SETTINGS_ROW_SUMMARY = [
  SETTINGS_ROW_HEAD_BASE,
  "-mx-2 px-2 list-none [&::-webkit-details-marker]:hidden rounded-sm cursor-pointer",
  "[@media(hover:hover)]:hover:bg-hover",
].join(" ");

const SETTINGS_ROW_FORM =
  "p-[14px_0_18px] [&_form_[data-text-button][type=submit]]:justify-self-start";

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
      <span className={SETTINGS_ROW_TEXT}>
        <span className={SETTINGS_ROW_NAME}>
          {icon}
          {name}
        </span>
        {value && <span className={SETTINGS_ROW_VALUE}>{value}</span>}
      </span>
      {action && <span className={SETTINGS_ROW_ACTION}>{action}</span>}
    </>
  );
  if (!children) {
    return (
      <li className={SETTINGS_ROW}>
        <div className={SETTINGS_ROW_DIV}>{head}</div>
      </li>
    );
  }
  return (
    <li className={SETTINGS_ROW}>
      <details>
        <summary className={SETTINGS_ROW_SUMMARY}>{head}</summary>
        <div className={SETTINGS_ROW_FORM}>{children}</div>
      </details>
    </li>
  );
}
