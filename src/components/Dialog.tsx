import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { IconX } from "@tabler/icons-react";
import type { ReactNode, RefObject } from "react";
import { Button } from "./Button";
import styles from "@/styles/components.module.scss";

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  side?: boolean;
  wide?: boolean;
  initialFocus?: boolean | RefObject<HTMLElement | null>;
}

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  pending?: boolean;
  error?: string | null;
  confirmDisabled?: boolean;
  tone?: "primary" | "danger";
  onConfirm: () => void;
  children?: ReactNode;
}

export function Dialog({
  open,
  onOpenChange,
  title,
  children,
  side = false,
  wide = false,
  initialFocus,
}: DialogProps) {
  return (
    <BaseDialog.Root open={open} onOpenChange={onOpenChange}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className={styles.dialogBackdrop} data-side={side || undefined} />
        <BaseDialog.Popup
          className={styles.dialogPopup}
          data-side={side || undefined}
          data-wide={wide || undefined}
          initialFocus={initialFocus}
        >
          <BaseDialog.Title className={styles.dialogTitle}>{title}</BaseDialog.Title>
          {children}
          <BaseDialog.Close className={styles.dialogClose} aria-label="Fechar">
            <IconX aria-hidden="true" />
          </BaseDialog.Close>
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  pending = false,
  error = null,
  confirmDisabled = false,
  tone = "primary",
  onConfirm,
  children,
}: ConfirmDialogProps) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className={styles.dialogBackdrop} />
        <AlertDialog.Popup className={styles.dialogPopup}>
          <AlertDialog.Title className={styles.dialogTitle}>{title}</AlertDialog.Title>
          <AlertDialog.Description className={styles.dialogDescription}>
            {description}
          </AlertDialog.Description>
          {children}
          {error && (
            <p className={styles.sheetError} role="alert">
              {error}
            </p>
          )}
          <DialogActions>
            <AlertDialog.Close render={<Button tone="secondary">Cancelar</Button>} />
            <Button tone={tone} disabled={pending || confirmDisabled} onClick={onConfirm}>
              {pending ? "Aguarde…" : confirmLabel}
            </Button>
          </DialogActions>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

export function DialogActions({ children }: { children: ReactNode }) {
  return <div className={styles.dialogActions}>{children}</div>;
}
