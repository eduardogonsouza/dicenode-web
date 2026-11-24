import styles from "@/styles/components.module.scss";
import { LogoRing } from "./Logo";
import { RollingDie } from "./RollingDie";

interface LoadingScreenProps {
  label?: string;
  contained?: boolean;
}

export function LoadingScreen({ label = "Carregando…", contained = false }: LoadingScreenProps) {
  return (
    <div className={styles.loading} role="status" data-contained={contained || undefined}>
      <div className={styles.loadingCenter}>
        <div className={styles.loadingCard}>
          <svg
            className={styles.loadingMark}
            viewBox="0 0 64 64"
            aria-hidden="true"
            focusable="false"
            fill="none"
            stroke="currentColor"
            strokeLinejoin="round"
          >
            <LogoRing />
            <RollingDie />
          </svg>
          <p className={styles.loadingLabel}>{label}</p>
        </div>
      </div>
    </div>
  );
}
