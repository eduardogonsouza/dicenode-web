import { IconChevronDown, IconChevronUp } from "@tabler/icons-react";
import { useEffect, useRef, type ReactNode, type PointerEvent as ReactPointerEvent } from "react";

const HAND_DRAWER_BACKDROP = "fixed z-3 inset-0 p-0 bg-[#00000073] border-none cursor-default";
const HAND_DRAWER =
  "relative z-4 col-start-1 row-start-3 grid grid-rows-[auto_minmax(0,1fr)] min-w-0 bg-bg border-t border-line-strong data-open:fixed max-md:data-open:inset-x-0 data-open:bottom-0 [@media(height>500px)]:data-open:max-h-[min(84dvh,900px)] data-open:rounded-t-md data-open:shadow-[0_-16px_40px_rgb(0_0_0/0.5)] data-open:motion-safe:not-in-data-reduce-motion:animate-hand-drawer md:data-open:right-4 md:data-open:left-auto md:data-open:w-[420px] [@media(max-height:500px)]:data-open:max-h-[92dvh]";
const HAND_DRAWER_BAR =
  "group/drawer relative grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 min-h-[58px] pt-3.5 pr-[max(16px,env(safe-area-inset-right))] pb-[max(10px,env(safe-area-inset-bottom))] pl-[max(16px,env(safe-area-inset-left))] text-text text-left bg-transparent border-0 cursor-pointer touch-none select-none focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-4px] in-data-open:pb-3 in-data-open:[border-bottom:1px_solid_var(--line)] max-[401px]:gap-2 [@media(max-height:500px)]:min-h-11 [@media(max-height:500px)]:pt-2.5 [@media(max-height:500px)]:not-in-data-open:pb-[max(6px,env(safe-area-inset-bottom))]";
const HAND_DRAWER_HANDLE =
  "absolute top-1.5 left-1/2 w-10 h-1 bg-line-strong rounded-full -translate-x-1/2 [@media(max-height:500px)]:top-1";
const HAND_DRAWER_SITUATION =
  "truncate [font:800_var(--text-display-sm)/1.2_var(--font-sans)] [@media(max-height:500px)]:text-[length:var(--text-lg)]";
const HAND_DRAWER_DETAIL =
  "[font:400_var(--text-sm)/1_var(--font-sans)] text-muted whitespace-nowrap";
const HAND_DRAWER_TOGGLE =
  "inline-flex items-center gap-1.5 min-h-9 py-0 pr-2.5 pl-3 [font:600_var(--text-xs)/1_var(--font-sans)] text-text whitespace-nowrap border border-line-strong rounded-md motion-safe:not-in-data-reduce-motion:[transition:color_var(--duration-state)_var(--ease-out),background-color_var(--duration-state)_var(--ease-out)] [&_svg]:size-4 [&_svg]:text-brand-ink not-in-data-open:group-hover/drawer:bg-hover not-in-data-open:group-hover/drawer:border-muted in-data-open:bg-brand-soft in-data-open:border-brand max-[401px]:px-[9px] [@media(max-height:500px)]:min-h-[30px]";
const HAND_DRAWER_TOGGLE_TEXT = "max-[401px]:sr-only";
const HAND_DRAWER_BODY =
  "min-h-0 pt-3 pr-[max(12px,env(safe-area-inset-right))] pb-[max(16px,env(safe-area-inset-bottom))] pl-[max(12px,env(safe-area-inset-left))] overflow-y-auto overscroll-contain";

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
      const inOverlay =
        event.target instanceof Element && event.target.closest("[role=dialog], [role=menu]");
      if (event.key === "Escape" && !inOverlay) onOpenChange(false);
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
          className={HAND_DRAWER_BACKDROP}
          aria-label="Fechar a minha ficha"
          tabIndex={-1}
          onClick={() => onOpenChange(false)}
        />
      )}
      <section
        className={HAND_DRAWER}
        data-open={open || undefined}
        aria-label="Gaveta da minha ficha"
      >
        <button
          type="button"
          className={HAND_DRAWER_BAR}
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
          <span className={HAND_DRAWER_HANDLE} aria-hidden="true" />
          <span className={HAND_DRAWER_SITUATION}>{situation}</span>
          {detail && <span className={HAND_DRAWER_DETAIL}>{detail}</span>}
          <span className={HAND_DRAWER_TOGGLE}>
            <span className={HAND_DRAWER_TOGGLE_TEXT}>{open ? "Recolher" : "Minha ficha"}</span>
            {open ? <IconChevronDown aria-hidden="true" /> : <IconChevronUp aria-hidden="true" />}
          </span>
        </button>
        {open && (
          <div id="ficha-de-mao" className={HAND_DRAWER_BODY}>
            {children}
          </div>
        )}
      </section>
    </>
  );
}
