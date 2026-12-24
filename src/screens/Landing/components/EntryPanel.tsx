import { AccessOptions } from "@/screens/Landing/components/PublicSections";
import { Link } from "react-router";
import { buttonClass } from "@/components/Button";
import { SignInForm } from "./SignInForm";
import { hasPendingInvite } from "@/utils/auth/returnPath";
import { env } from "@/utils/env";
function QuickTableContent({ showLocalNote }: { showLocalNote?: boolean }) {
  return (
    <div className="grid gap-3.5">
      {showLocalNote && (
        <p className="m-0 [font:400_var(--text-md)/1.55_var(--font-sans)]">
          Este endereço está configurado só para a mesa local, sem contas.
        </p>
      )}
      <p className="m-0 [font:400_var(--text-md)/1.55_var(--font-sans)]">
        Abra a mesa completa na hora, sem criar conta. Ideal para testar ou jogar presencialmente
        com uma TV.
      </p>
      <ul className="grid gap-2 m-0 pl-4.5 [font:400_var(--text-md)/1.5_var(--font-sans)] text-muted [&_li::marker]:text-line-strong">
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
    <aside
      id="entrar"
      className="self-center overflow-hidden text-text bg-surface border border-solid border-line rounded-lg [box-shadow:var(--shadow-md)] max-lg:justify-self-center max-lg:w-[min(100%,460px)]"
      aria-label="Entrar ou abrir a mesa rápida"
    >
      {env.remoteEnabled ? (
        <AccessOptions invite={hasPendingInvite()} form={<SignInForm returnTo={returnTo} />} />
      ) : (
        <section
          className="grid gap-3 py-5.5 px-6 bg-surface [outline:none]"
          aria-labelledby="mesa-rapida-titulo"
        >
          <h2
            id="mesa-rapida-titulo"
            className="m-0 [font:800_var(--text-nav-title-sm)/26px_var(--font-sans)] [letter-spacing:-0.01em]"
          >
            Mesa rápida
          </h2>
          <QuickTableContent showLocalNote />
        </section>
      )}
    </aside>
  );
}
