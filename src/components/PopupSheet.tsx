import { Dialog } from "@base-ui/react/dialog";
import { IconX } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Button } from "@/components/Button";

interface PopupSheetProps {
  title: string;
  narrow?: boolean;
  trigger: ReactNode;
  children: ReactNode;
}

export function PopupSheet({ title, narrow = false, trigger, children }: PopupSheetProps) {
  return (
    <Dialog.Root>
      <Dialog.Trigger
        render={
          <Button className="max-md:min-h-11 max-xs:px-2 max-md:[&_svg]:size-[1.3em] max-xs:[&_svg]:hidden" />
        }
      >
        {trigger}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop
          forceRender
          className="fixed inset-0 z-20 bg-[#000000b3] [transition:opacity_var(--duration-state)_var(--ease-out)] data-starting-style:opacity-0 data-ending-style:opacity-0"
        />
        <Dialog.Popup
          className="fixed z-20 max-md:inset-x-0 max-md:bottom-0 md:top-1/2 md:left-1/2 md:-translate-1/2 md:not-data-narrow:w-[min(560px,calc(100vw-24px))] md:data-narrow:w-[min(420px,calc(100vw-24px))] max-md:max-h-[90dvh] md:max-h-[calc(100dvh-32px)] max-md:pb-[env(safe-area-inset-bottom)] overflow-y-auto overscroll-contain text-text bg-surface max-md:border-t md:border border-line max-md:rounded-t-lg md:rounded-lg shadow-lg text-[length:var(--text-md)] leading-[1.35] font-medium [transition:opacity_var(--duration-state)_var(--ease-out)] data-starting-style:opacity-0 data-ending-style:opacity-0"
          data-narrow={narrow || undefined}
        >
          <header className="sticky top-0 z-1 flex items-center justify-between py-4 px-5 bg-surface border-b border-line">
            <Dialog.Title className="m-0 [font:700_var(--text-xl)/1.25_var(--font-sans)]">
              {title}
            </Dialog.Title>
            <Dialog.Close
              render={<Button className="size-10 pointer-coarse:size-11 px-0" />}
              aria-label="Fechar"
            >
              <IconX aria-hidden="true" />
            </Dialog.Close>
          </header>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
