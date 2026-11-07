import { buttonClass } from "@/components/Button";
import { oauthStartUrl } from "@/features/auth/api";
import type { OAuthProvider } from "@/types/auth";
import styles from "./forms.module.css";

const PROVIDERS: readonly { id: OAuthProvider; label: string }[] = [
  { id: "google", label: "Entrar com Google" },
  { id: "discord", label: "Entrar com Discord" },
];

export function OAuthButtons({ returnTo }: { returnTo: string }) {
  return (
    <div className={styles.stack}>
      {PROVIDERS.map(({ id, label }) => (
        <a key={id} href={oauthStartUrl(id, returnTo)} className={buttonClass("outline")}>
          {label}
        </a>
      ))}
    </div>
  );
}
