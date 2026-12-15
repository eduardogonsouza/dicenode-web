import { IconChevronDown, IconChevronUp } from "@tabler/icons-react";
import { useEffect, useRef, type ReactNode, type PointerEvent as ReactPointerEvent } from "react";
import styles from "@/styles/live.module.scss";

const PULL = 28;

interface HandDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  situation: string;
  detail?: ReactNode;
  children: ReactNode;
}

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
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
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
        className={`${styles.handDrawer} md:data-open:right-4 md:data-open:left-auto md:data-open:w-[420px] [@media(max-height:500px)]:data-open:max-h-[92dvh]`}
        data-open={open || undefined}
        aria-label="Gaveta da ficha de mão"
      >
        <button
          type="button"
          className={`${styles.handDrawerBar} max-[401px]:gap-2 [@media(max-height:500px)]:min-h-11 [@media(max-height:500px)]:pt-2.5 [@media(max-height:500px)]:not-in-data-open:pb-[max(6px,env(safe-area-inset-bottom))]`}
          aria-expanded={open}
          aria-controls={open ? "ficha-de-mao" : undefined}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          onClick={(event) => {
            if (event.detail === 0 || !pull.current?.moved) onOpenChange(!open);
          }}
        >
          <span
            className={`${styles.handDrawerHandle} [@media(max-height:500px)]:top-1`}
            aria-hidden="true"
          />
          <span className={`${styles.handDrawerSituation} [@media(max-height:500px)]:text-[15px]`}>
            {situation}
          </span>
          {detail && <span className={styles.handDrawerDetail}>{detail}</span>}
          <span
            className={`${styles.handDrawerToggle} max-[401px]:px-[9px] [@media(max-height:500px)]:min-h-[30px]`}
          >
            <span className={`${styles.handDrawerToggleText} max-[401px]:sr-only`}>
              {open ? "Recolher" : "Minha ficha"}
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
