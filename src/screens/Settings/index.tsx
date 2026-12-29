import type { ReactNode } from "react";
import { Navigate, useParams } from "react-router";
import { PageHeader } from "@/components/PageHeader";
import { SETTINGS_SECTIONS, type SettingsSection } from "@/utils/settings/sections";
import { AccountSection } from "./components/AccountSection";
import { DevicesSection } from "./components/DevicesSection";
import { PreferencesSection } from "./components/PreferencesSection";
import { PrivacySection } from "./components/PrivacySection";
import { SettingsNav } from "./components/SettingsNav";
import { TermsSection } from "./components/TermsSection";

const CONTENT: Record<SettingsSection, ReactNode> = {
  preferencias: <PreferencesSection />,
  privacidade: <PrivacySection />,
  conta: <AccountSection />,
  aparelhos: <DevicesSection />,
  termos: <TermsSection />,
};

export function SettingsPage() {
  const { secao = "preferencias" } = useParams();
  const section = SETTINGS_SECTIONS.find(({ key }) => key === secao);
  if (!section) {
    return <Navigate to="/configuracoes" replace />;
  }
  return (
    <div className="w-full max-w-[1060px] mx-auto">
      <PageHeader title="Configurações" />
      <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[200px_minmax(0,1fr)] gap-4 md:gap-6 items-start">
        <SettingsNav current={section.key} />
        <section
          className="min-w-0 p-4 md:p-5 text-text bg-surface border border-line rounded-lg"
          aria-labelledby="settings-title"
        >
          <h2
            id="settings-title"
            className="m-0 pb-3 [font:700_var(--text-xl)/1.2_var(--font-sans)] tracking-[-0.01em]"
          >
            {"title" in section ? section.title : section.label}
          </h2>
          {CONTENT[section.key]}
        </section>
      </div>
    </div>
  );
}
