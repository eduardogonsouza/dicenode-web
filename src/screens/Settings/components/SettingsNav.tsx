import { Link } from "react-router";
import { SETTINGS_SECTIONS, type SettingsSection } from "@/utils/settings/sections";
import styles from "@/styles/settings.module.scss";

export function SettingsNav({ current }: { current: SettingsSection }) {
  return (
    <nav className={styles.settingsNav} aria-label="Seções">
      {SETTINGS_SECTIONS.map(({ key, label, icon: Icon }) => (
        <Link
          key={key}
          to={`/configuracoes/${key}`}
          aria-current={key === current ? "page" : undefined}
          data-danger={key === "excluir" || undefined}
        >
          <Icon aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
