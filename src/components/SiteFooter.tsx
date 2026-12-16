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
import { SITE_HOME } from "@/components/siteClasses";

const SITE_FOOTER = "grid gap-6 max-w-[1200px] my-0 mx-auto p-[40px_32px_48px] max-sm:px-4";

const SITE_FOOTER_TOP =
  "flex flex-wrap items-start gap-[24px_72px] pb-6 [border-bottom:1px_solid_var(--line)]";

const SITE_FOOTER_LINKS = [
  "grid [grid-template-rows:repeat(3,auto)] grid-flow-col gap-[16px_64px] [&_a]:[font:700_var(--text-sm)/1.2_var(--font-sans)]",
  "[&_a]:[text-decoration:underline_1px_transparent] [&_a]:[text-underline-offset:4px] [&_a]:text-text",
  "[&_a]:[transition:color_var(--duration-state)_var(--ease-out),text-decoration-color_var(--duration-state)_var(--ease-out)]",
  "[@media(hover:hover)]:[&_a:hover]:text-text [@media(hover:hover)]:[&_a:hover]:[text-decoration-color:currentColor]",
  "max-sm:grid-rows-none max-sm:grid-flow-row",
].join(" ");

const SITE_FOOTER_BUY = [
  "in-data-site-footer-links:inline-flex in-data-site-footer-links:items-center in-data-site-footer-links:gap-1",
  "in-data-site-footer-links:text-text [[data-site-footer-links]_&_svg]:w-3.5 [[data-site-footer-links]_&_svg]:h-3.5",
].join(" ");

const SITE_FOOTER_NOTES =
  "grid [justify-items:center] gap-1.5 text-center [&_p]:m-0 [&_p]:text-balance [&_p]:[font:400_var(--text-xs)/1.6_var(--font-sans)] [&_p]:text-muted";

const ACCESSIBLE_LABEL = "sr-only";

export function SiteFooter() {
  return (
    <footer className={SITE_FOOTER}>
      <div className={SITE_FOOTER_TOP}>
        <Link to="/" className={SITE_HOME} aria-label="DiceNode, página inicial">
          <Logo />
        </Link>
        <nav data-site-footer-links="" className={SITE_FOOTER_LINKS} aria-label="Termos e créditos">
          {LEGAL_LINKS.map(({ to, label }) => (
            <Link key={to} to={to}>
              {label}
            </Link>
          ))}
          {CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`}>Entre em contato</a>}
          <a href={BUY_ORDEM_URL} target="_blank" rel="noreferrer" className={SITE_FOOTER_BUY}>
            Compre Ordem Paranormal
            <IconExternalLink aria-hidden="true" />
            <span className={ACCESSIBLE_LABEL}> (abre em outra aba)</span>
          </a>
        </nav>
      </div>
      <div className={SITE_FOOTER_NOTES}>
        <p>{ORDEM_RIGHTS}</p>
        <p>
          {FAN_NOTICE} ©&nbsp;{new Date().getFullYear()}&nbsp;DiceNode.
        </p>
      </div>
    </footer>
  );
}
