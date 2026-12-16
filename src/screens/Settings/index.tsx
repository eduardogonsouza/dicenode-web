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
import { SHEET_PAPER } from "@/components/sheetClasses";

const SHEET_SECTION_TITLE = [
  "m-[0_0_13px] [font:600_var(--text-xs)/24px_var(--font-sans)] [border-bottom:2px_solid_var(--line-strong)] max-md:m-0",
  "max-md:border-0 max-md:[font:700_var(--text-nav-title-sm)/1.2_var(--font-sans)] max-md:text-text",
].join(" ");

const SETTINGS_PAGE = "w-full max-w-[880px] mx-auto";

const SETTINGS_LAYOUT =
  "grid [grid-template-columns:210px_minmax(0,1fr)] gap-4.5 items-start max-md:grid-cols-1";

const SETTINGS_CONTENT = `${SHEET_PAPER} max-md:not-in-data-section:hidden [box-shadow:var(--shadow-md)] gap-4 [&>div>[data-text-button]]:justify-self-start`;

const SETTINGS_BACK =
  "hidden items-center gap-1 justify-self-start min-h-11 [font:600_var(--text-lg)/1.3_var(--font-sans)] text-text [&_svg]:w-4.5 [&_svg]:h-4.5 max-md:inline-flex max-md:-ml-3 max-md:w-11 max-md:justify-center";

const SETTINGS_HEADING = "max-md:in-data-section:hidden";
const SECTION_HEADING = "max-md:flex max-md:items-center max-md:gap-1";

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
    <div className={SETTINGS_PAGE} data-section={secao ? "" : undefined}>
      <div className={SETTINGS_HEADING}>
        <PageHeader title="Configurações" />
      </div>
      <div className={SETTINGS_LAYOUT}>
        <SettingsNav current={section.key} />
        <section className={SETTINGS_CONTENT} aria-labelledby="settings-title">
          <div className={SECTION_HEADING}>
            <Link
              to="/configuracoes"
              className={SETTINGS_BACK}
              aria-label="Voltar para Configurações"
            >
              <IconChevronLeft aria-hidden="true" />
            </Link>
            <h2 id="settings-title" className={SHEET_SECTION_TITLE}>
              {section.label}
            </h2>
          </div>
          {CONTENT[section.key]}
        </section>
      </div>
    </div>
  );
}
