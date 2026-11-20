import { IconChevronDown, IconChevronUp } from "@tabler/icons-react";
import { useEffect, useRef, type ReactNode, type PointerEvent as ReactPointerEvent } from "react";
import styles from "@/styles/live.module.scss";

/** How far (in pixels) the bar has to be pulled before it opens or closes. */
const PULL = 28;

interface HandDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What the closed bar says: whose turn it is, or that combat has not started. */
  situation: string;
  detail?: ReactNode;
  children: ReactNode;
}

/**
 * The hand sheet lives in a drawer at the bottom of the players screen. Closed,
 * it is a bar with the situation; tap it or pull it up to open the sheet over
 * the map, and pull it down, tap outside or press Escape to close it.
 */
export function HandDrawer({ open, onOpenChange, situation, detail, children }: HandDrawerProps) {
  const pull = useRef<{ y: number; moved: boolean } | null>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") onOpenChange(false);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open, onOpenChange]);

  const start = (event: ReactPointerEvent<HTMLButtonElement>) => {
    pull.current = { y: event.clientY, moved: false };
  };
  const move = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = pull.current;
    if (!current) return;
    const distance = event.clientY - current.y;
    if (!open && distance < -PULL) {
      current.moved = true;
      onOpenChange(true);
    } else if (open && distance > PULL) {
      current.moved = true;
      onOpenChange(false);
    }
  };
  const end = () => {
    // A pull already opened or closed the drawer; let the click that follows pass.
    if (pull.current?.moved) {
      setTimeout(() => (pull.current = null));
      return;
    }
    pull.current = null;
  };

  return (
    <>
      {open && (
        <button
          type="button"
          className={styles.handDrawerBackdrop}
          aria-label="Fechar a ficha de mão"
          tabIndex={-1}
          onClick={() => onOpenChange(false)}
        />
      )}
      <section
        className={styles.handDrawer}
        data-open={open || undefined}
        aria-label="Gaveta da ficha de mão"
      >
        <button
          type="button"
          className={styles.handDrawerBar}
          aria-expanded={open}
          aria-controls="ficha-de-mao"
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          onClick={() => {
            if (!pull.current?.moved) onOpenChange(!open);
          }}
        >
          <span className={styles.handDrawerHandle} aria-hidden="true" />
          <span className={styles.handDrawerSituation}>{situation}</span>
          {detail && <span className={styles.handDrawerDetail}>{detail}</span>}
          <span className={styles.handDrawerToggle}>
            <span className={styles.handDrawerToggleText}>
              {open ? "Recolher" : "Ficha de mão"}
            </span>
            {open ? <IconChevronDown aria-hidden="true" /> : <IconChevronUp aria-hidden="true" />}
          </span>
        </button>
        {open && (
          <div id="ficha-de-mao" className={styles.handDrawerBody}>
            {children}
          </div>
        )}
      </section>
    </>
  );
}
