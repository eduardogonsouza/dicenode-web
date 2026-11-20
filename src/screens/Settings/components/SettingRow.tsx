import type { ReactNode } from "react";
import styles from "@/styles/settings.module.scss";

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
      <span className={styles.settingsRowText}>
        <span className={styles.settingsRowName}>
          {icon}
          {name}
        </span>
        {value && <span className={styles.settingsRowValue}>{value}</span>}
      </span>
      {action && <span className={styles.settingsRowAction}>{action}</span>}
    </>
  );
  if (!children) {
    return (
      <li className={styles.settingsRow}>
        <div className={styles.settingsRowHead}>{head}</div>
      </li>
    );
  }
  return (
    <li className={styles.settingsRow}>
      <details>
        <summary className={styles.settingsRowHead}>{head}</summary>
        <div className={styles.settingsRowForm}>{children}</div>
      </details>
    </li>
  );
}
