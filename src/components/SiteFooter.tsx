import { IconExternalLink } from "@tabler/icons-react";
import { Link } from "react-router";
import { Logo } from "@/components/Logo";
import {
  BUY_ORDEM_URL,
  CONTACT_EMAIL,
  FAN_NOTICE,
  LEGAL_LINKS,
  ORDEM_RIGHTS,
} from "@/utils/legal/links";
import styles from "@/styles/legal.module.scss";

export function SiteFooter() {
  return (
    <footer className={`${styles.siteFooter} max-sm:px-4`}>
      <div className={styles.siteFooterTop}>
        <Link to="/" className={styles.siteHome} aria-label="DiceNode, página inicial">
          <Logo />
        </Link>
        <nav
          className={`${styles.siteFooterLinks} max-sm:grid-rows-none max-sm:grid-flow-row`}
          aria-label="Termos e créditos"
        >
          {LEGAL_LINKS.map(({ to, label }) => (
            <Link key={to} to={to}>
              {label}
            </Link>
          ))}
          {CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`}>Entre em contato</a>}
          <a href={BUY_ORDEM_URL} target="_blank" rel="noreferrer" className={styles.siteFooterBuy}>
            Compre Ordem Paranormal
            <IconExternalLink aria-hidden="true" />
            <span className="sr-only"> (abre em outra aba)</span>
          </a>
        </nav>
      </div>
      <div className={styles.siteFooterNotes}>
        <p>{ORDEM_RIGHTS}</p>
        <p>
          {FAN_NOTICE} ©&nbsp;{new Date().getFullYear()}&nbsp;DiceNode.
        </p>
      </div>
    </footer>
  );
}
