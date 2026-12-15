import { Tabs } from "@base-ui/react/tabs";
import { Link } from "react-router";
import { buttonClass } from "@/components/Button";
import { SignInForm } from "./SignInForm";
import formStyles from "@/styles/auth.module.scss";
import { hasPendingInvite } from "@/utils/auth/returnPath";
import { env } from "@/utils/env";
import styles from "@/styles/landing.module.scss";

function QuickTableContent({ showLocalNote }: { showLocalNote?: boolean }) {
  return (
    <div className={styles.landingPageQuick}>
      {showLocalNote && (
        <p className={formStyles.formsText}>
          Este endereço está configurado só para a mesa local, sem contas.
        </p>
      )}
      <p className={formStyles.formsText}>
        Abra a mesa completa na hora, sem criar conta. Ideal para testar ou jogar presencialmente
        com uma TV.
      </p>
      <ul className={styles.landingPageQuickList}>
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
      className={`${styles.landingPagePanel} max-lg:justify-self-center max-lg:w-[min(100%,460px)]`}
      aria-label="Entrar ou abrir a mesa rápida"
    >
      {env.remoteEnabled ? (
        <Tabs.Root defaultValue="entrar">
          <Tabs.List className={styles.landingPageTabs} aria-label="Como começar">
            <Tabs.Tab value="entrar" className={styles.landingPageTab}>
              Entrar
            </Tabs.Tab>
            <Tabs.Tab value="mesa" className={styles.landingPageTab}>
              Mesa rápida
            </Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="entrar" className={styles.landingPagePanelPart}>
            {hasPendingInvite() && (
              <p className={styles.landingPageInvite}>
                Você recebeu um convite para uma campanha. Entre ou crie uma conta para aceitar.
              </p>
            )}
            <h2 className="sr-only">Entrar</h2>
            <SignInForm returnTo={returnTo} />
          </Tabs.Panel>
          <Tabs.Panel value="mesa" className={styles.landingPagePanelPart}>
            <h2 className="sr-only">Mesa rápida</h2>
            <QuickTableContent />
          </Tabs.Panel>
        </Tabs.Root>
      ) : (
        <section className={styles.landingPagePanelPart} aria-labelledby="mesa-rapida-titulo">
          <h2 id="mesa-rapida-titulo" className={formStyles.formsHeading}>
            Mesa rápida
          </h2>
          <QuickTableContent showLocalNote />
        </section>
      )}
    </aside>
  );
}
