import { IconChevronDown } from "@tabler/icons-react";
import { useEffect, useRef, type ReactNode, type PointerEvent as ReactPointerEvent } from "react";

const PULL = 28;

interface HandDrawerProps {
  onClose: () => void;
  children: ReactNode;
}

export function HandDrawer({ onClose, children }: HandDrawerProps) {
  const pullStart = useRef<number | null>(null);

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      const inOverlay =
        event.target instanceof Element && event.target.closest("[role=dialog], [role=menu]");
      if (event.key === "Escape" && !inOverlay) onClose();
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [onClose]);

  const start = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pullStart.current = event.clientY;
  };
  const move = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (pullStart.current !== null && event.clientY - pullStart.current > PULL) {
      pullStart.current = null;
      onClose();
    }
  };
  const end = () => {
    pullStart.current = null;
  };

  return (
    <>
      <button
        type="button"
        className="fixed z-3 inset-0 p-0 bg-[#00000073] border-none cursor-default"
        aria-label="Fechar a minha ficha"
        tabIndex={-1}
        onClick={onClose}
      />
      <section
        className="fixed z-4 bottom-0 max-md:inset-x-0 md:right-4 md:w-[420px] grid grid-rows-[auto_minmax(0,1fr)] min-w-0 bg-bg border-t border-line-strong rounded-t-md shadow-[0_-16px_40px_rgb(0_0_0/0.5)] motion-safe:not-in-data-reduce-motion:animate-hand-drawer [@media(height>500px)]:max-h-[min(84dvh,900px)] [@media(max-height:500px)]:max-h-[92dvh]"
        aria-label="Gaveta da minha ficha"
      >
        <button
          type="button"
          className="relative flex items-center justify-between gap-3 min-h-[58px] pt-3.5 pr-[max(16px,env(safe-area-inset-right))] pb-3 pl-[max(16px,env(safe-area-inset-left))] text-text text-left bg-transparent border-0 border-b border-line cursor-pointer touch-none select-none focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-4px] [&_svg]:size-5 [&_svg]:text-muted"
          aria-label="Recolher a minha ficha"
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          onClick={onClose}
        >
          <span
            className="absolute top-1.5 left-1/2 w-10 h-1 bg-line-strong rounded-full -translate-x-1/2"
            aria-hidden="true"
          />
          <span className="truncate [font:800_var(--text-display-sm)/1.2_var(--font-sans)]">
            Minha ficha
          </span>
          <IconChevronDown aria-hidden="true" />
        </button>
        <div className="min-h-0 pt-3 pr-[max(12px,env(safe-area-inset-right))] pb-[max(16px,env(safe-area-inset-bottom))] pl-[max(12px,env(safe-area-inset-left))] overflow-y-auto overscroll-contain">
          {children}
        </div>
      </section>
    </>
  );
}
