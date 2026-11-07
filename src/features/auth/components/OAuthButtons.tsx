import { buttonClass } from "@/components/Button";
import { oauthStartUrl } from "@/features/auth/api";
import type { OAuthProvider } from "@/types/auth";
import styles from "./forms.module.css";

const PROVIDERS: readonly { id: OAuthProvider; label: string }[] = [
  { id: "google", label: "Google" },
  { id: "discord", label: "Discord" },
];

export function OAuthButtons({ returnTo }: { returnTo: string }) {
  return (
    <div className={styles.pair}>
      {PROVIDERS.map(({ id, label }) => (
        <a
          key={id}
          href={oauthStartUrl(id, returnTo)}
          className={buttonClass("outline")}
          aria-label={`Entrar com ${label}`}
        >
          {label}
        </a>
      ))}
    </div>
  );
}
