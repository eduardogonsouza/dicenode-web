import { AccessOptions } from "@/screens/Landing/components/PublicSections";
import { Link } from "react-router";
import { buttonClass } from "@/components/Button";
import { SignInForm } from "./SignInForm";
import { hasPendingInvite } from "@/utils/auth/returnPath";
import { env } from "@/utils/env";
import { AUTH_TEXT } from "@/components/authClasses";
const FORMS_HEADING =
  "m-0 [font:800_var(--text-nav-title-sm)/26px_var(--font-sans)] [letter-spacing:-0.01em]";
const LANDING_PAGE_QUICK = "grid gap-3.5";
const LANDING_PAGE_QUICK_LIST =
  "grid gap-2 m-0 pl-4.5 [font:400_var(--text-md)/1.5_var(--font-sans)] text-muted [&_li::marker]:text-line-strong";
const LANDING_PAGE_PANEL =
  "self-center overflow-hidden text-text bg-surface border border-solid border-line rounded-lg [box-shadow:var(--shadow-md)] max-lg:justify-self-center max-lg:w-[min(100%,460px)]";
const LANDING_PAGE_PANEL_PART = "grid gap-3 py-5.5 px-6 bg-surface [outline:none]";
function QuickTableContent({ showLocalNote }: { showLocalNote?: boolean }) {
  return (
    <div className={LANDING_PAGE_QUICK}>
      {showLocalNote && (
        <p className={AUTH_TEXT}>
          Este endereço está configurado só para a mesa local, sem contas.
        </p>
      )}
      <p className={AUTH_TEXT}>
        Abra a mesa completa na hora, sem criar conta. Ideal para testar ou jogar presencialmente
        com uma TV.
      </p>
      <ul className={LANDING_PAGE_QUICK_LIST}>
        <li>Salva direto neste navegador</li>
        <li>Tela dos jogadores abre numa TV ou janela deste computador</li>
        <li>Para jogar online com o grupo, entre com uma conta</li>
      </ul>
      <Link to="/guest" className={buttonClass("primary")}>
        Abrir mesa rápida
      </Link>
    </div>
  );
}
export function EntryPanel({ returnTo }: { returnTo: string }) {
  return (
    <aside id="entrar" className={LANDING_PAGE_PANEL} aria-label="Entrar ou abrir a mesa rápida">
      {env.remoteEnabled ? (
        <AccessOptions invite={hasPendingInvite()} form={<SignInForm returnTo={returnTo} />} />
      ) : (
        <section className={LANDING_PAGE_PANEL_PART} aria-labelledby="mesa-rapida-titulo">
          <h2 id="mesa-rapida-titulo" className={FORMS_HEADING}>
            Mesa rápida
          </h2>
          <QuickTableContent showLocalNote />
        </section>
      )}
    </aside>
  );
}
