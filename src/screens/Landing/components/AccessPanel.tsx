import { Dialog } from "@base-ui/react/dialog";
import { IconX } from "@tabler/icons-react";
import { useCallback, useEffect, useRef, type CSSProperties } from "react";
import { Notice } from "@/components/Notice";
import { PageTitle } from "@/components/PageHeader";
import { useKeyboardInset } from "@/hooks/browser";
import { hasPendingInvite } from "@/utils/auth/returnPath";
import { ForgotPasswordForm } from "./ForgotPasswordForm";
import { SignInForm } from "./SignInForm";
import { SignUpForm } from "./SignUpForm";

export type AccessForm = "enter" | "create" | "forgot";

const TITLES: Readonly<Record<AccessForm, string>> = {
  enter: "Entrar",
  create: "Criar conta",
  forgot: "Criar uma senha nova",
};

const INVITE_NOTES: Partial<Record<AccessForm, string>> = {
  enter: "Entre ou crie uma conta para aceitar o convite da campanha.",
  create: "Você recebeu um convite para uma campanha. Crie a conta para aceitar.",
};

interface AccessPanelProps {
  form: AccessForm;
  returnTo: string;
  onChange: (form: AccessForm) => void;
  onClose: () => void;
}

export function AccessPanel({ form, returnTo, onChange, onClose }: AccessPanelProps) {
  const popup = useRef<HTMLDivElement>(null);
  const keyboard = useKeyboardInset();
  const firstField = useCallback(() => popup.current?.querySelector("input") ?? true, []);
  const inviteNote = hasPendingInvite() ? INVITE_NOTES[form] : undefined;
  const enter = () => onChange("enter");

  useEffect(() => {
    popup.current?.querySelector("input")?.focus({ preventScroll: true });
  }, [form]);

  return (
    <Dialog.Root
      open
      modal={false}
      disablePointerDismissal
      onOpenChange={(open) => !open && onClose()}
    >
      <PageTitle title={TITLES[form]} />
      <Dialog.Portal>
        <Dialog.Popup
          ref={popup}
          initialFocus={firstField}
          style={{ "--keyboard": `${keyboard}px` } as CSSProperties}
          className="fixed z-20 top-19 right-7 grid gap-4 w-[390px] max-h-[calc(100dvh-96px)] overflow-y-auto overscroll-contain p-6 text-text bg-surface border border-solid border-line rounded-lg shadow-lg [transition:opacity_var(--duration-state)_var(--ease-out),translate_var(--duration-state)_var(--ease-out)] data-starting-style:opacity-0 motion-safe:data-starting-style:translate-y-3 max-md:inset-[auto_0_var(--keyboard)] max-md:w-auto max-md:max-h-[calc(92dvh-var(--keyboard))] max-md:px-4 max-md:border-x-0 max-md:border-b-0 max-md:rounded-b-none"
        >
          <div className="flex items-center justify-between gap-3">
            <Dialog.Title className="m-0 [font:700_var(--text-xl)/1.3_var(--font-sans)] tracking-[-0.01em]">
              {TITLES[form]}
            </Dialog.Title>
            <Dialog.Close
              className="grid place-items-center size-9 pointer-coarse:size-11 -mr-2 text-muted bg-transparent border border-solid border-transparent rounded-sm cursor-pointer hover:text-text hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] [&_svg]:size-[18px]"
              aria-label="Fechar"
            >
              <IconX aria-hidden="true" />
            </Dialog.Close>
          </div>
          {inviteNote && <Notice tone="status">{inviteNote}</Notice>}
          {form === "enter" && (
            <SignInForm
              returnTo={returnTo}
              onCreate={() => onChange("create")}
              onForgot={() => onChange("forgot")}
            />
          )}
          {form === "create" && <SignUpForm returnTo={returnTo} onEnter={enter} />}
          {form === "forgot" && <ForgotPasswordForm onEnter={enter} />}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
