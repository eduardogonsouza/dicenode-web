import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { IconX } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { BrewIconButton } from "./BrewButton";
import { BrewTitle } from "./BrewText";

interface BrewWindowProps {
  open: boolean;
  title: string;
  firstFocus: string;
  onClose: () => void;
  wide?: boolean;
  children: ReactNode;
}

export function BrewWindow({
  open,
  title,
  firstFocus,
  onClose,
  wide = false,
  children,
}: BrewWindowProps) {
  return (
    <BaseDialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop
          className={`
            fixed inset-0 z-20 bg-[#000000b3]
            [transition:opacity_var(--duration-state)_var(--ease-out)]
            [&:is([data-starting-style],[data-ending-style])]:opacity-0
          `}
        />
        <BaseDialog.Popup
          className={`
            fixed z-20 max-h-[92dvh] overflow-y-auto overscroll-contain
            text-text bg-surface border border-solid border-line-strong shadow-lg
            [transition:opacity_var(--duration-state)_var(--ease-out)]
            [&:is([data-starting-style],[data-ending-style])]:opacity-0
            max-md:[inset:auto_0_0] max-md:pt-1 max-md:px-5 max-md:pb-[calc(20px+env(safe-area-inset-bottom))]
            max-md:[border-radius:var(--radius-lg)_var(--radius-lg)_0_0]
            md:top-1/2 md:left-1/2 md:[transform:translate(-50%,-50%)] md:pt-2 md:px-6 md:pb-6 md:rounded-lg
            md:not-data-wide:w-[min(620px,92vw)] md:data-wide:w-[min(720px,92vw)]
          `}
          data-wide={wide || undefined}
          data-brew-window=""
          initialFocus={() =>
            document.querySelector<HTMLElement>(`[data-brew-window] :is(${firstFocus})`)
          }
        >
          <div className="flex items-center justify-between gap-3 m-[12px_0_16px]">
            <BaseDialog.Title render={<BrewTitle />}>{title}</BaseDialog.Title>
            <BaseDialog.Close render={<BrewIconButton aria-label="Fechar" />}>
              <IconX aria-hidden="true" />
            </BaseDialog.Close>
          </div>
          {children}
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
