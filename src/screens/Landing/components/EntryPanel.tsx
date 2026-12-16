import { Tabs } from "@base-ui/react/tabs";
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

const LANDING_PAGE_TABS = "grid grid-cols-2 bg-raised [border-bottom:1px_solid_var(--line)]";

const LANDING_PAGE_TAB = [
  "min-h-11.5 py-0 px-3 [font:700_var(--text-md)/1_var(--font-sans)] text-muted bg-transparent border-0",
  "[border-bottom:2px_solid_transparent] cursor-pointer",
  "[transition:color_var(--duration-state)_var(--ease-out),background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)]",
  "hover:not-data-active:text-text hover:not-data-active:bg-hover-raised data-active:text-text data-active:bg-surface",
  "data-active:[border-bottom-color:var(--brand)] focus-visible:[outline:2px_solid_var(--brand)]",
  "focus-visible:[outline-offset:-2px]",
].join(" ");

const LANDING_PAGE_PANEL_PART = "grid gap-3 py-5.5 px-6 bg-surface [outline:none]";

const LANDING_PAGE_INVITE =
  "m-0 pl-3 [font:700_var(--text-sm)/1.5_var(--font-sans)] [border-left:1px_solid_var(--line-strong)]";

const ACCESSIBLE_LABEL = "sr-only";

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
        <Tabs.Root defaultValue="entrar">
          <Tabs.List className={LANDING_PAGE_TABS} aria-label="Como começar">
            <Tabs.Tab value="entrar" className={LANDING_PAGE_TAB}>
              Entrar
            </Tabs.Tab>
            <Tabs.Tab value="mesa" className={LANDING_PAGE_TAB}>
              Mesa rápida
            </Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="entrar" className={LANDING_PAGE_PANEL_PART}>
            {hasPendingInvite() && (
              <p className={LANDING_PAGE_INVITE}>
                Você recebeu um convite para uma campanha. Entre ou crie uma conta para aceitar.
              </p>
            )}
            <h2 className={ACCESSIBLE_LABEL}>Entrar</h2>
            <SignInForm returnTo={returnTo} />
          </Tabs.Panel>
          <Tabs.Panel value="mesa" className={LANDING_PAGE_PANEL_PART}>
            <h2 className={ACCESSIBLE_LABEL}>Mesa rápida</h2>
            <QuickTableContent />
          </Tabs.Panel>
        </Tabs.Root>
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
