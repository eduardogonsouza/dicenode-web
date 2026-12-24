import { Link } from "react-router";
import { textButtonClass } from "@/components/TextButton";
import { CONTACT_EMAIL, LEGAL_LINKS } from "@/utils/legal/links";

const SETTINGS_LINKS = "[&_a]:inline-flex [&_a]:items-center [&_a]:min-h-11";

export function TermsSection() {
  return (
    <nav
      className={`flex flex-wrap items-center gap-[8px_18px] ${SETTINGS_LINKS}`}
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
