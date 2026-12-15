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
      <div className="max-md:in-data-section:hidden">
        <PageHeader title="Configurações" />
      </div>
      <div className={`${styles.settingsLayout} max-md:grid-cols-1`}>
        <SettingsNav current={section.key} />
        <section
          className={`${sheet.sheetPaper} max-md:p-5 ${styles.settingsContent} max-md:not-in-data-section:hidden`}
          aria-labelledby="settings-title"
        >
          <div className="max-md:flex max-md:items-center max-md:gap-1">
            <Link
              to="/configuracoes"
              className={`${styles.settingsBack} max-md:inline-flex max-md:-ml-3 max-md:w-11 max-md:justify-center`}
              aria-label="Voltar para Configurações"
            >
              <IconChevronLeft aria-hidden="true" />
            </Link>
            <h2
              id="settings-title"
              className={`${sheet.sheetSectionTitle} max-md:m-0 max-md:border-0 max-md:[font:700_22px/1.2_var(--font-sans)] max-md:text-text`}
            >
              {section.label}
            </h2>
          </div>
          {CONTENT[section.key]}
        </section>
      </div>
    </div>
  );
}
