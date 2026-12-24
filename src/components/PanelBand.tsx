import { firstLetter } from "@/utils/format";
import type { DrawerFact } from "@/utils/tabletop/shell/tokenDrawer";

const PANEL_BAND =
  "grid grid-cols-[52px_minmax(0,1fr)] items-center gap-y-1.5 gap-x-3 mt-1 mb-1.5 py-3 px-3.5 text-text bg-raised";
const PANEL_BAND_PORTRAIT =
  "grid place-items-center size-[52px] overflow-hidden [font:800_var(--text-display-sm)/1_var(--font-sans)] text-text bg-raised border-2 border-line-strong rounded-full [&_img]:size-full [&_img]:object-cover";
const PANEL_BAND_INFO = "grid gap-1 min-w-0";
const PANEL_BAND_NAME = "truncate [font:800_var(--text-display-md)/1.15_var(--font-sans)]";
const PANEL_BAND_FACTS = "flex flex-wrap gap-y-1 gap-x-3.5";
const PANEL_BAND_FACT =
  "grid gap-px [&>span]:[font:400_var(--text-xs)/1.1_var(--font-sans)] [&>span]:text-muted [&>b]:[font:600_var(--text-md)/1.2_var(--font-sans)]";
const PANEL_BAND_NOTE = "col-span-full [font:400_var(--text-sm)/1.3_var(--font-sans)] text-muted";

interface PanelBandProps {
  name: string;
  showName?: boolean;
  image?: string | null;
  facts: DrawerFact[];
  note: string;
}

export function PanelBand({ name, showName = true, image, facts, note }: PanelBandProps) {
  return (
    <header className={PANEL_BAND}>
      <span className={PANEL_BAND_PORTRAIT}>
        {image ? <img src={image} alt="" /> : firstLetter(name)}
      </span>
      <span className={PANEL_BAND_INFO}>
        {showName && <strong className={PANEL_BAND_NAME}>{name}</strong>}
        <span className={PANEL_BAND_FACTS}>
          {facts.map(({ label, value }) => (
            <span key={label} className={PANEL_BAND_FACT}>
              <span>{label}</span>
              <b>{value}</b>
            </span>
          ))}
        </span>
      </span>
      <small className={PANEL_BAND_NOTE}>{note}</small>
    </header>
  );
}
