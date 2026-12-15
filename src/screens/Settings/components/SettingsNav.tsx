import { IconChevronRight } from "@tabler/icons-react";
import { Link } from "react-router";
import { SETTINGS_SECTIONS, type SettingsSection } from "@/utils/settings/sections";
import styles from "@/styles/settings.module.scss";

export function SettingsNav({ current }: { current: SettingsSection }) {
  return (
    <nav className={`${styles.settingsNav} max-md:in-data-section:hidden`} aria-label="Seções">
      {SETTINGS_SECTIONS.map(({ key, label, icon: Icon }) => (
        <Link
          key={key}
          to={`/configuracoes/${key}`}
          aria-current={key === current ? "page" : undefined}
          data-danger={key === "excluir" || undefined}
          className="max-md:min-h-13 max-md:aria-[current=page]:not-data-danger:text-muted max-md:aria-[current=page]:not-data-danger:[background:none] max-md:aria-[current=page]:shadow-none"
        >
          <Icon aria-hidden="true" />
          {label}
          <IconChevronRight className="ml-auto hidden max-md:block" aria-hidden="true" />
        </Link>
      ))}
    </nav>
  );
}
