import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { IconX } from "@tabler/icons-react";
import type { ComponentProps, ReactNode, RefObject } from "react";
import { Button } from "./Button";
import { PanelError } from "@/components/PanelText";

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  side?: boolean;
  wide?: boolean;
  framedHead?: ReactNode;
  initialFocus?: boolean | RefObject<HTMLElement | null>;
}

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  pending?: boolean;
  error?: string | null;
  confirmDisabled?: boolean;
  tone?: "primary" | "danger";
  onConfirm: () => void;
  children?: ReactNode;
}

function DialogBackdrop(props: ComponentProps<typeof BaseDialog.Backdrop>) {
  return (
    <BaseDialog.Backdrop
      className="fixed inset-0 z-20 bg-[#000000b3] [transition:opacity_var(--duration-state)_var(--ease-out)] [&:is([data-starting-style],[data-ending-style])]:opacity-0"
      {...props}
    />
  );
}

function DialogPopup(props: ComponentProps<typeof BaseDialog.Popup>) {
  return (
    <BaseDialog.Popup
      className="[transition:opacity_var(--duration-state)_var(--ease-out)] [&:is([data-starting-style],[data-ending-style])]:opacity-0 fixed z-20 top-1/2 left-1/2 grid gap-3 w-[min(calc(100vw-32px),460px)] max-h-[calc(100dvh-48px)] overflow-y-auto p-[clamp(18px,5vw,var(--space-6))] text-text bg-surface border border-solid border-line rounded-lg shadow-lg [transform:translate(-50%,-50%)] not-data-side:data-wide:w-[min(calc(100vw-32px),680px)] data-side:[inset:0_0_0_auto] data-side:flex data-side:flex-col data-side:gap-0 data-side:w-[min(100vw,640px)] data-side:max-h-none data-side:h-dvh data-side:overflow-hidden data-side:p-0 data-side:[border-width:0_0_0_1px] data-side:[border-radius:var(--radius-lg)_0_0_var(--radius-lg)] data-side:[transform:var(--dialog-transform,none)] data-side:[transition:opacity_var(--duration-state)_var(--ease-out),transform_var(--duration-moment)_var(--ease-out)] motion-safe:data-side:[&:is([data-starting-style],[data-ending-style])]:[--dialog-transform:translateX(32px)] data-framed:flex data-framed:flex-col data-framed:gap-0 data-framed:p-0 data-framed:overflow-hidden sm:data-framed:w-[min(calc(100vw-32px),900px)] max-sm:data-framed:w-full max-sm:data-framed:[inset:auto_0_0] max-sm:data-framed:[transform:none] max-sm:data-framed:max-h-[94dvh] max-sm:data-framed:[border-width:1px_0_0] max-sm:data-framed:[border-radius:var(--radius-lg)_var(--radius-lg)_0_0]"
      {...props}
    />
  );
}

function DialogTitle({ children }: { children: ReactNode }) {
  return (
    <BaseDialog.Title className="m-0 pr-11 [font:700_var(--text-xl)/1.3_var(--font-sans)] tracking-[-0.01em] in-data-side:[padding:20px_64px_0_22px]">
      {children}
    </BaseDialog.Title>
  );
}

export function Dialog({
  open,
  onOpenChange,
  title,
  children,
  side = false,
  wide = false,
  framedHead,
  initialFocus,
}: DialogProps) {
  const framed = framedHead !== undefined;
  return (
    <BaseDialog.Root open={open} onOpenChange={onOpenChange}>
      <BaseDialog.Portal>
        <DialogBackdrop forceRender data-side={side || undefined} />
        <DialogPopup
          data-side={side || undefined}
          data-wide={wide || undefined}
          data-framed={framed || undefined}
          initialFocus={initialFocus}
        >
          {framed ? (
            <div className="flex flex-none flex-wrap items-center gap-y-2 gap-x-4 py-5 pr-16 pl-6 max-sm:pt-[18px] max-sm:pb-3 max-sm:pl-4">
              <BaseDialog.Title className="flex-1 min-w-0 m-0 [font:700_var(--text-xl)/1.3_var(--font-sans)] tracking-[-0.01em] max-sm:basis-full">
                {title}
              </BaseDialog.Title>
              {framedHead}
            </div>
          ) : (
            <DialogTitle>{title}</DialogTitle>
          )}
          {children}
          <BaseDialog.Close
            className="absolute top-3.5 right-3.5 grid place-items-center size-9 m-0 text-muted bg-transparent border border-solid border-transparent rounded-sm cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] hover:text-text hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 [&_svg]:size-[18px] in-data-framed:translate-x-1/2 in-data-framed:-translate-y-1/2 sm:in-data-framed:top-[33px] sm:in-data-framed:right-[33px] max-sm:in-data-framed:top-[31px] max-sm:in-data-framed:right-[25px]"
            aria-label="Fechar"
          >
            <IconX aria-hidden="true" />
          </BaseDialog.Close>
        </DialogPopup>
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
  cancelLabel = "Cancelar",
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
        <DialogBackdrop />
        <DialogPopup>
          <DialogTitle>{title}</DialogTitle>
          <AlertDialog.Description className="m-0 [font:400_var(--text-md)/1.55_var(--font-sans)] text-muted">
            {description}
          </AlertDialog.Description>
          {children}
          {error && <PanelError role="alert">{error}</PanelError>}
          <DialogActions>
            <AlertDialog.Close render={<Button tone="secondary">{cancelLabel}</Button>} />
            <Button tone={tone} disabled={pending || confirmDisabled} onClick={onConfirm}>
              {pending ? "Aguarde…" : confirmLabel}
            </Button>
          </DialogActions>
        </DialogPopup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

export function DialogActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap justify-end gap-2 mt-3">{children}</div>;
}
