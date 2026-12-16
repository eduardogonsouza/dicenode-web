import { LogoRing } from "./Logo";
import { RollingDie } from "./RollingDie";

const LOADING =
  "fixed inset-0 z-5 grid place-content-center text-text bg-bg data-loading-contained:absolute data-loading-contained:block data-loading-contained:bg-[rgb(0_0_0/0.82)]";

const LOADING_CENTER =
  "grid place-content-center in-data-loading-contained:sticky in-data-loading-contained:top-0 in-data-loading-contained:h-[min(100%,100dvh)]";

const LOADING_CARD =
  "grid justify-items-center gap-5 in-data-loading-contained:pt-8 in-data-loading-contained:px-11 in-data-loading-contained:pb-6 in-data-loading-contained:bg-raised in-data-loading-contained:border in-data-loading-contained:border-line in-data-loading-contained:rounded-sm in-data-loading-contained:shadow-[0_18px_48px_rgb(0_0_0/0.45)]";

const LOADING_MARK = "size-[120px]";

const LOADING_LABEL = "m-0 [font:400_var(--text-md)/1.5_var(--font-sans)] text-muted";

interface LoadingScreenProps {
  label?: string;
  contained?: boolean;
}

export function LoadingScreen({ label = "Carregando…", contained = false }: LoadingScreenProps) {
  return (
    <div className={LOADING} role="status" data-loading-contained={contained || undefined}>
      <div className={LOADING_CENTER}>
        <div className={LOADING_CARD}>
          <svg
            className={LOADING_MARK}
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
          <p className={LOADING_LABEL}>{label}</p>
        </div>
      </div>
    </div>
  );
}
