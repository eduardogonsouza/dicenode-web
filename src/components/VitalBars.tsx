import { shownVitals, VITALS } from "@/utils/characters/sheet";
import type { CharacterData, CharacterVitals } from "@/types/character";

interface PointBar {
  id: string;
  label: string;
  name: string;
  current: number;
  limit: number | null;
}

interface VitalBarsProps {
  data: CharacterData;
  max: CharacterVitals | null;
}

export function PointBars({ points, wrap }: { points: readonly PointBar[]; wrap?: boolean }) {
  return (
    <span
      className="grid gap-2.5 not-data-wrap:grid-flow-col not-data-wrap:auto-cols-[minmax(0,1fr)] not-data-wrap:in-data-[view=grid]:grid-flow-row in-data-[view=grid]:gap-1.5 data-wrap:grid-cols-[repeat(auto-fit,minmax(110px,1fr))]"
      data-wrap={wrap || undefined}
    >
      {points.map(({ id, label, name, current, limit }) => (
        <span key={id} className="grid grid-cols-[minmax(0,1fr)] gap-[5px]">
          <span className="flex items-baseline justify-between gap-1">
            <abbr
              title={name}
              className="min-w-0 truncate no-underline [font:600_var(--text-xs)/1.35_var(--font-sans)] text-muted"
            >
              {label}
            </abbr>
            <span className="[font-family:var(--font-stencil)] text-[length:var(--text-lg)] font-normal leading-[1.35] tabular-nums text-text">
              {current}
              <span className="text-[length:var(--text-xs)] text-muted">/{limit ?? "—"}</span>
            </span>
          </span>
          <span
            className="block h-2 p-px overflow-hidden bg-bg border border-line-strong rounded-(--radius-pill)"
            aria-hidden="true"
          >
            <span
              className="block h-full bg-text rounded-(--radius-pill)"
              style={{ width: `${limit ? Math.min(100, (current / limit) * 100) : 0}%` }}
            />
          </span>
        </span>
      ))}
    </span>
  );
}

export function VitalBars({ data, max }: VitalBarsProps) {
  const shown = shownVitals(data);
  return (
    <PointBars
      points={VITALS.filter(({ key }) => shown.includes(key)).map(({ key, label, name }) => ({
        id: key,
        label,
        name,
        current: data.vitals[key],
        limit: max?.[key] ?? null,
      }))}
    />
  );
}
