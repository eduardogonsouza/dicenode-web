import { Link } from "react-router";
import { oauthStartUrl } from "@/api/auth";
import type { OAuthProvider } from "@/types/auth";
import { ProviderMark } from "./ProviderMark";
import styles from "@/styles/auth.module.scss";

// Text approved by each brand: Google lists "Continuar com o Google" among its
// localized button texts, and the Discord button mirrors it so both carry the
// same weight on the page.
const PROVIDERS: readonly { id: OAuthProvider; text: string; className: string }[] = [
  { id: "google", text: "Continuar com o Google", className: styles.oauthGoogle ?? "" },
  { id: "discord", text: "Continuar com o Discord", className: styles.oauthDiscord ?? "" },
];

export function OAuthButtons({ returnTo }: { returnTo: string }) {
  return (
    <>
      <div className={styles.oauthList}>
        {PROVIDERS.map(({ id, text, className }) => (
          <a key={id} href={oauthStartUrl(id, returnTo)} className={`${styles.oauth} ${className}`}>
            <ProviderMark provider={id} onColor={id === "discord"} className={styles.oauthLogo} />
            <span>{text}</span>
          </a>
        ))}
      </div>
      <p className={styles.formsFine}>
        Ao criar uma conta, você confirma ter pelo menos 13 anos e aceita os{" "}
        <Link to="/termos">Termos de uso</Link> e a{" "}
        <Link to="/privacidade">Política de privacidade</Link>.
      </p>
    </>
  );
}
