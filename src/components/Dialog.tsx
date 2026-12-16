import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { IconX } from "@tabler/icons-react";
import type { ReactNode, RefObject } from "react";
import { Button } from "./Button";
import { PANEL_ERROR } from "./panelClasses";

const FADE =
  "[transition:opacity_var(--duration-state)_var(--ease-out)] [&:is([data-starting-style],[data-ending-style])]:opacity-0";
const BACKDROP = `fixed inset-0 z-20 bg-[#000000b3] ${FADE}`;
const POPUP = `${FADE} fixed z-20 top-1/2 left-1/2 grid gap-3 w-[min(calc(100vw-32px),460px)] max-h-[calc(100dvh-48px)] overflow-y-auto p-[clamp(18px,5vw,var(--space-6))] text-text bg-surface border border-solid border-line rounded-lg shadow-lg [transform:translate(-50%,-50%)] not-data-side:data-wide:w-[min(calc(100vw-32px),680px)] data-side:[inset:0_0_0_auto] data-side:flex data-side:flex-col data-side:gap-0 data-side:w-[min(100vw,640px)] data-side:max-h-none data-side:h-dvh data-side:overflow-hidden data-side:p-0 data-side:[border-width:0_0_0_1px] data-side:[border-radius:var(--radius-lg)_0_0_var(--radius-lg)] data-side:[transform:var(--dialog-transform,none)] data-side:[transition:opacity_var(--duration-state)_var(--ease-out),transform_var(--duration-moment)_var(--ease-out)] motion-safe:data-side:[&:is([data-starting-style],[data-ending-style])]:[--dialog-transform:translateX(32px)]`;
const TITLE =
  "m-0 pr-11 [font:700_var(--text-xl)/1.3_var(--font-sans)] tracking-[-0.01em] in-data-side:[padding:20px_64px_0_22px]";
const CLOSE =
  "absolute top-3.5 right-3.5 grid place-items-center size-9 m-0 text-muted bg-transparent border border-solid border-transparent rounded-sm cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] hover:text-text hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 [&_svg]:size-[18px]";
const DESCRIPTION = "m-0 [font:400_var(--text-md)/1.55_var(--font-sans)] text-muted";
const ACTIONS = "flex flex-wrap justify-end gap-2 mt-3";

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
        <BaseDialog.Backdrop className={BACKDROP} data-side={side || undefined} />
        <BaseDialog.Popup
          className={POPUP}
          data-side={side || undefined}
          data-wide={wide || undefined}
          initialFocus={initialFocus}
        >
          <BaseDialog.Title className={TITLE}>{title}</BaseDialog.Title>
          {children}
          <BaseDialog.Close className={CLOSE} aria-label="Fechar">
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
        <AlertDialog.Backdrop className={BACKDROP} />
        <AlertDialog.Popup className={POPUP}>
          <AlertDialog.Title className={TITLE}>{title}</AlertDialog.Title>
          <AlertDialog.Description className={DESCRIPTION}>
            {description}
          </AlertDialog.Description>
          {children}
          {error && (
            <p className={PANEL_ERROR} role="alert">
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
  return <div className={ACTIONS}>{children}</div>;
}
