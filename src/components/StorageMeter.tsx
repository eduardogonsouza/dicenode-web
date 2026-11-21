import type { CSSProperties } from "react";
import { useStorageUsage } from "@/hooks/profile/queries";
import { storageSummary } from "@/utils/profile/storage";
import styles from "@/styles/components.module.scss";

type MeterVariant = "panel" | "foot" | "rail";

const LABEL: Record<MeterVariant, string> = {
  panel: "Armazenamento",
  foot: "Armazenamento",
  rail: "Espaço",
};

export function StorageMeter({ variant }: { variant: MeterVariant }) {
  const { data } = useStorageUsage();
  if (!data) return null;
  const summary = storageSummary(data);
  const percent = Math.round(summary.share * 100);

  return (
    <div
      className={styles.storageMeter}
      data-variant={variant}
      data-nearly-full={summary.nearlyFull || undefined}
    >
      <span className={styles.storageMeterLabel}>{LABEL[variant]}</span>
      {variant === "rail" ? (
        <span className={styles.storageMeterValue}>{percent}%</span>
      ) : (
        <span className={styles.storageMeterValues}>
          <span>{summary.used}</span>
          <span>{summary.nearlyFull ? "Quase cheio" : summary.free}</span>
        </span>
      )}
      <span
        role="meter"
        aria-label="Armazenamento da conta"
        aria-valuemin={0}
        aria-valuemax={data.quotaBytes}
        aria-valuenow={Math.min(data.usedBytes, data.quotaBytes)}
        aria-valuetext={`${summary.used} usados, ${summary.free}`}
        className={styles.storageMeterTrack}
        style={{ "--share": `${percent}%` } as CSSProperties}
      />
    </div>
  );
}
