import { Link } from "react-router";
import { textButtonClass } from "@/components/TextButton";
import { CONTACT_EMAIL, LEGAL_LINKS } from "@/utils/legal/links";
import sheet from "@/styles/components.module.scss";
import styles from "@/styles/settings.module.scss";

export function TermsSection() {
  return (
    <nav
      className={`${sheet.sheetInlineActions} ${styles.settingsLinks}`}
      aria-label="Termos e créditos"
    >
      {LEGAL_LINKS.map(({ to, label }) => (
        <Link key={to} to={to} className={textButtonClass()}>
          {label}
        </Link>
      ))}
      {CONTACT_EMAIL && (
        <a href={`mailto:${CONTACT_EMAIL}`} className={textButtonClass()}>
          Entre em contato
        </a>
      )}
    </nav>
  );
}
