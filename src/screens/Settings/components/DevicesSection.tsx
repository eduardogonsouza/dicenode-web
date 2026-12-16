import { IconDevices } from "@tabler/icons-react";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { describeError } from "@/api/describeError";
import { signOutEverywhere } from "@/api/settings";
import { Button } from "@/components/Button";
import { ConfirmDialog } from "@/components/Dialog";
import { DIALOG_FORM } from "@/components/formClasses";
import { PANEL_MUTED } from "@/components/panelClasses";

export function DevicesSection() {
  const [confirming, setConfirming] = useState(false);
  const signOutAll = useMutation({ mutationFn: signOutEverywhere });
  return (
    <div className={DIALOG_FORM}>
      <p className={PANEL_MUTED}>
        Encerra a sessão neste aparelho e em todos os outros onde a conta estiver aberta.
      </p>
      <Button tone="secondary" onClick={() => setConfirming(true)}>
        <IconDevices aria-hidden="true" />
        Sair de todos os aparelhos
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Sair de todos os aparelhos?"
        description="Você vai precisar entrar de novo em cada aparelho."
        confirmLabel="Sair de todos"
        pending={signOutAll.isPending}
        error={signOutAll.isError ? describeError(signOutAll.error) : null}
        onConfirm={() => signOutAll.mutate()}
      />
    </div>
  );
}
