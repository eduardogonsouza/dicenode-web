import { Toaster as Sonner, toast } from "sonner";
import styles from "@/styles/components.module.scss";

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
        classNames: { toast: styles.toasterToast, actionButton: styles.toasterAction },
      }}
    />
  );
}
