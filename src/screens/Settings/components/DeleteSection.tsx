import { IconUserX } from "@tabler/icons-react";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { describeError } from "@/api/describeError";
import { deleteAccount } from "@/api/settings";
import { Button } from "@/components/Button";
import { ConfirmDialog } from "@/components/Dialog";
import { TextField } from "@/components/TextField";
import { useSession } from "@/utils/session/store";
import { needsReauthentication, ReauthenticateButton } from "./Reauthenticate";
import { DIALOG_FORM } from "@/components/formClasses";
import { PANEL_MUTED } from "@/components/panelClasses";

const DELETE_MESSAGES = {
  bad_request: "O e-mail digitado não confere com o da conta.",
  reauthentication_required: "Por segurança, entre de novo antes de excluir a conta.",
};

export function DeleteSection() {
  const email = useSession()?.profile.email ?? "";
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const remove = useMutation({ mutationFn: deleteAccount });
  const confirmEmail = typed.trim();
  const matches = email !== "" && confirmEmail.toLowerCase() === email.toLowerCase();

  const toggle = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setTyped("");
      remove.reset();
    }
  };

  return (
    <div className={DIALOG_FORM}>
      <p className={PANEL_MUTED}>
        Apaga a conta, as campanhas que você criou, as mesas e as imagens enviadas. Isso não tem
        volta.
      </p>
      <Button tone="danger" onClick={() => setOpen(true)}>
        <IconUserX aria-hidden="true" />
        Excluir minha conta…
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={toggle}
        title="Excluir a conta de vez?"
        description="Tudo o que é seu no DiceNode some. Quem participa das suas campanhas perde o acesso a elas."
        confirmLabel="Excluir a conta"
        tone="danger"
        pending={remove.isPending}
        confirmDisabled={!matches}
        error={remove.isError ? describeError(remove.error, DELETE_MESSAGES) : null}
        onConfirm={() => remove.mutate(confirmEmail)}
      >
        <TextField
          label="E-mail da conta"
          name="confirmEmail"
          type="email"
          autoComplete="off"
          hint={`Digite ${email} para confirmar.`}
          value={typed}
          onValueChange={setTyped}
        />
        {needsReauthentication(remove.error) && <ReauthenticateButton />}
      </ConfirmDialog>
    </div>
  );
}
