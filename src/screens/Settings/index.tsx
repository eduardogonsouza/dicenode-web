import { IconChevronLeft } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Link, Navigate, useParams } from "react-router";
import { PageHeader } from "@/components/PageHeader";
import { SETTINGS_SECTIONS, type SettingsSection } from "@/utils/settings/sections";
import { AccountSection } from "./components/AccountSection";
import { DeleteSection } from "./components/DeleteSection";
import { DevicesSection } from "./components/DevicesSection";
import { PreferencesSection } from "./components/PreferencesSection";
import { PrivacySection } from "./components/PrivacySection";
import { SettingsNav } from "./components/SettingsNav";
import { TermsSection } from "./components/TermsSection";
import sheet from "@/styles/components.module.scss";
import styles from "@/styles/settings.module.scss";

const CONTENT: Record<SettingsSection, ReactNode> = {
  conta: <AccountSection />,
  preferencias: <PreferencesSection />,
  privacidade: <PrivacySection />,
  aparelhos: <DevicesSection />,
  termos: <TermsSection />,
  excluir: <DeleteSection />,
};

export function SettingsPage() {
  const { secao } = useParams();
  const section = SETTINGS_SECTIONS.find(({ key }) => key === (secao ?? "conta"));
  if (!section) {
    return <Navigate to="/configuracoes" replace />;
  }
  return (
    <div className={styles.settingsPage} data-section={secao ? "" : undefined}>
      <PageHeader title="Configurações" />
      <div className={`${styles.settingsLayout} max-md:grid-cols-1`}>
        <SettingsNav current={section.key} />
        <section
          className={`${sheet.sheetPaper} max-md:p-5 ${styles.settingsContent} max-md:not-in-data-section:hidden`}
          aria-labelledby="settings-title"
        >
          <Link to="/configuracoes" className={`${styles.settingsBack} max-md:inline-flex`}>
            <IconChevronLeft aria-hidden="true" />
            Configurações
          </Link>
          <h2 id="settings-title" className={sheet.sheetSectionTitle}>
            {section.label}
          </h2>
          {CONTENT[section.key]}
        </section>
      </div>
    </div>
  );
}
