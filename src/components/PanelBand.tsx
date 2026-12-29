import { firstLetter } from "@/utils/format";
import type { DrawerFact } from "@/utils/tabletop/shell/tokenDrawer";

interface PanelBandProps {
  name: string;
  showName?: boolean;
  image?: string | null;
  facts: DrawerFact[];
  note: string;
}

export function PanelBand({ name, showName = true, image, facts, note }: PanelBandProps) {
  return (
    <header className="grid grid-cols-[52px_minmax(0,1fr)] items-center gap-y-1.5 gap-x-3 mt-1 mb-1.5 py-3 px-3.5 text-text bg-raised">
      <span className="grid place-items-center size-[52px] overflow-hidden [font:800_var(--text-display-sm)/1_var(--font-sans)] text-text bg-raised border-2 border-line-strong rounded-full [&_img]:size-full [&_img]:object-cover">
        {image ? <img src={image} alt="" /> : firstLetter(name)}
      </span>
      <span className="grid gap-1 min-w-0">
        {showName && (
          <strong className="truncate [font:800_var(--text-display-md)/1.15_var(--font-sans)]">
            {name}
          </strong>
        )}
        <span className="flex flex-wrap gap-y-1 gap-x-3.5">
          {facts.map(({ label, value }) => (
            <span
              key={label}
              className="grid gap-px [&>span]:[font:400_var(--text-xs)/1.1_var(--font-sans)] [&>span]:text-muted [&>b]:[font:600_var(--text-md)/1.2_var(--font-sans)]"
            >
              <span>{label}</span>
              <b>{value}</b>
            </span>
          ))}
        </span>
      </span>
      <small className="col-span-full [font:400_var(--text-sm)/1.3_var(--font-sans)] text-muted">
        {note}
      </small>
    </header>
  );
}
