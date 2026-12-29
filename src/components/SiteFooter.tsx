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

export function SiteFooter() {
  return (
    <footer className="grid gap-6 max-w-[1200px] my-0 mx-auto p-[40px_32px_48px] max-sm:px-4">
      <div className="flex flex-wrap items-start gap-[24px_72px] pb-6 [border-bottom:1px_solid_var(--line)]">
        <Link
          to="/"
          className="inline-flex no-underline hover:[filter:brightness(0.8)]"
          aria-label="DiceNode, página inicial"
        >
          <Logo />
        </Link>
        <nav
          data-site-footer-links=""
          className="grid [grid-template-rows:repeat(3,auto)] grid-flow-col gap-[16px_64px] [&_a]:[font:700_var(--text-sm)/1.2_var(--font-sans)] [&_a]:[text-decoration:underline_1px_transparent] [&_a]:[text-underline-offset:4px] [&_a]:text-text [&_a]:[transition:color_var(--duration-state)_var(--ease-out),text-decoration-color_var(--duration-state)_var(--ease-out)] [@media(hover:hover)]:[&_a:hover]:text-text [@media(hover:hover)]:[&_a:hover]:[text-decoration-color:currentColor] max-sm:grid-rows-none max-sm:grid-flow-row"
          aria-label="Termos e créditos"
        >
          {LEGAL_LINKS.map(({ to, label }) => (
            <Link key={to} to={to}>
              {label}
            </Link>
          ))}
          {CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`}>Entre em contato</a>}
          <a
            href={BUY_ORDEM_URL}
            target="_blank"
            rel="noreferrer"
            className="in-data-site-footer-links:inline-flex in-data-site-footer-links:items-center in-data-site-footer-links:gap-1 in-data-site-footer-links:text-text [[data-site-footer-links]_&_svg]:w-3.5 [[data-site-footer-links]_&_svg]:h-3.5"
          >
            Compre Ordem Paranormal
            <IconExternalLink aria-hidden="true" />
            <span className="sr-only"> (abre em outra aba)</span>
          </a>
        </nav>
      </div>
      <div className="grid [justify-items:center] gap-1.5 text-center [&_p]:m-0 [&_p]:text-balance [&_p]:[font:400_var(--text-xs)/1.6_var(--font-sans)] [&_p]:text-muted">
        <p>{ORDEM_RIGHTS}</p>
        <p>
          {FAN_NOTICE} ©&nbsp;{new Date().getFullYear()}&nbsp;DiceNode.
        </p>
      </div>
    </footer>
  );
}
