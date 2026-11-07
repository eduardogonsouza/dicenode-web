import { Undo2 } from "lucide-react";
import { Button } from "@/components/Button";
import { Logo } from "@/components/Logo";
import { Tooltip } from "@/components/Tooltip";
import styles from "./Shell.module.css";

interface TopBarProps {
  title: string;
  campaign: string;
  activeIsLive: boolean;
  onGoLive: () => void;
}

export function TopBar({ title, campaign, activeIsLive, onGoLive }: TopBarProps) {
  return (
    <header className={styles.top}>
      <Logo className={styles.brand} />
      <div className={styles.case}>
        <h1>{title}</h1>
        <span className={styles.campaign}>Campanha: {campaign}</span>
      </div>
      <span className={styles.demo}>
        <span>exemplo</span>
        <span className={styles.separator}> · </span>
        <span>não salva</span>
      </span>
      <Tooltip label="Nada para desfazer ainda">
        <Button aria-disabled="true" className={styles.undo}>
          <Undo2 aria-hidden="true" />
          <span className={styles.label}>Desfazer</span>
        </Button>
      </Tooltip>
      <Button
        tone="live"
        aria-disabled={activeIsLive || undefined}
        onClick={activeIsLive ? undefined : onGoLive}
      >
        {activeIsLive ? "No ar" : "Pôr no ar"}
      </Button>
    </header>
  );
}
