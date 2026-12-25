import { IconDevices } from "@tabler/icons-react";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { describeError } from "@/api/describeError";
import { signOutEverywhere } from "@/api/settings";
import { ConfirmDialog } from "@/components/Dialog";
import { SmallButton } from "@/components/SmallButton";
import { SettingRow } from "./SettingRow";

export function DevicesSection() {
  const [confirming, setConfirming] = useState(false);
  const signOutAll = useMutation({ mutationFn: signOutEverywhere });
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] m-0 p-0 list-none">
      <SettingRow
        name="Todos os aparelhos"
        icon={<IconDevices className="flex-none size-[1.3em]" aria-hidden="true" />}
        detail="Encerra a sessão neste aparelho e em todos os outros onde a conta estiver aberta."
        action={
          <SmallButton onClick={() => setConfirming(true)}>Sair de todos os aparelhos</SmallButton>
        }
      />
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
    </ul>
  );
}
