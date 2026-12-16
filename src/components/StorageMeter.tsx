import type { CSSProperties } from "react";
import { useStorageUsage } from "@/hooks/profile/queries";
import { storageSummary } from "@/utils/profile/storage";

const METER = [
  "grid grid-cols-[minmax(0,1fr)] gap-1.5 w-full text-text",
  "data-[meter=panel]:pt-3 data-[meter=panel]:px-3.5 data-[meter=panel]:pb-3.5 data-[meter=panel]:bg-bg data-[meter=panel]:border data-[meter=panel]:border-line",
  "data-[meter=rail]:justify-items-center data-[meter=rail]:gap-1 data-[meter=rail]:w-12",
].join(" ");

const METER_LABEL = "[font:600_var(--text-xs)/1.2_var(--font-sans)]";

const METER_VALUES =
  "flex flex-wrap justify-between gap-y-0.5 gap-x-2 [font:500_var(--text-sm)/1.35_var(--font-sans)] opacity-85";

const METER_VALUE = "[font:400_var(--text-md)/1_var(--font-stencil)]";

const METER_TRACK = [
  "block w-full h-1.5 [background:linear-gradient(currentcolor_0_0)_0_0_/_var(--share)_100%_no-repeat,color-mix(in_oklab,currentcolor_18%,transparent)]",
  "in-data-[meter=rail]:h-1",
  "in-data-meter-full:outline-1 in-data-meter-full:outline-solid in-data-meter-full:outline-current in-data-meter-full:outline-offset-1",
].join(" ");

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
  const { percent } = summary;

  return (
    <div className={METER} data-meter={variant} data-meter-full={summary.nearlyFull || undefined}>
      <span className={METER_LABEL}>{LABEL[variant]}</span>
      {variant === "rail" ? (
        <span className={METER_VALUE}>{percent}%</span>
      ) : (
        <span className={METER_VALUES}>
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
        className={METER_TRACK}
        style={{ "--share": `${percent}%` } as CSSProperties}
      />
    </div>
  );
}
