import { Toaster as Sonner, toast } from "sonner";

const TOASTER_TOAST = [
  "flex items-center gap-[var(--space-3)] box-border w-[min(520px,100vw_-_32px)] m-0 py-[var(--space-3)] px-[var(--space-4)]",
  "[font:500_var(--text-md)/1.4_var(--font-sans)] text-text bg-surface border border-solid border-line rounded-lg",
  "[box-shadow:var(--shadow-lg)]",
].join(" ");

const TOASTER_ACTION = [
  "flex-none ml-auto py-1.5 px-[var(--space-3)] [font:600_var(--text-sm)/1_var(--font-sans)] text-text bg-transparent border-0",
  "rounded-sm underline [text-decoration-color:var(--line-strong)] [text-underline-offset:3px] cursor-pointer",
  "[transition:background-color_var(--duration-state)_var(--ease-out)] hover:bg-hover",
  "hover:[text-decoration-color:var(--brand-ink)] focus-visible:[outline:2px_solid_var(--brand)]",
  "focus-visible:[outline-offset:2px]",
].join(" ");

const BAR_OFFSET = 66;
const MOBILE_OFFSET = { top: 104, left: 16, right: 16 };

export function toastUndo(message: string, onUndo: () => void) {
  toast(message, { action: { label: "Desfazer", onClick: onUndo } });
}

export function toastUndoable(
  message: string,
  { onUndo, onKeep }: { onUndo: () => void; onKeep: () => void },
) {
  let settled = false;
  const settle = (undo: boolean) => {
    if (settled) return;
    settled = true;
    if (undo) onUndo();
    else onKeep();
  };
  toast(message, {
    action: { label: "Desfazer", onClick: () => settle(true) },
    onAutoClose: () => settle(false),
    onDismiss: () => settle(false),
  });
}

export function Toaster() {
  return (
    <Sonner
      position="top-center"
      offset={BAR_OFFSET}
      mobileOffset={MOBILE_OFFSET}
      duration={5_000}
      toastOptions={{
        unstyled: true,
        classNames: { toast: TOASTER_TOAST, actionButton: TOASTER_ACTION },
      }}
    />
  );
}
