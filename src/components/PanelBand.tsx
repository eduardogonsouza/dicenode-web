import { initials } from "@/utils/format";
import type { DrawerFact } from "@/utils/tabletop/shell/tokenDrawer";
import styles from "@/styles/tabletop.module.scss";

interface PanelBandProps {
  name: string;
  showName?: boolean;
  image?: string | null;
  facts: DrawerFact[];
  note: string;
}

export function PanelBand({ name, showName = true, image, facts, note }: PanelBandProps) {
  return (
    <header className={styles.panelBand}>
      <span className={styles.panelBandPortrait}>
        {image ? <img src={image} alt="" /> : initials(name)}
      </span>
      <span className={styles.panelBandInfo}>
        {showName && <strong className={styles.panelBandName}>{name}</strong>}
        <span className={styles.panelBandFacts}>
          {facts.map(({ label, value }) => (
            <span key={label} className={styles.panelBandFact}>
              <span>{label}</span>
              <b>{value}</b>
            </span>
          ))}
        </span>
      </span>
      <small className={styles.panelBandNote}>{note}</small>
    </header>
  );
}
