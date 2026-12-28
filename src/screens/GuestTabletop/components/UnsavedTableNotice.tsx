import { IconRefresh } from "@tabler/icons-react";
import { useRevalidator } from "react-router";
import { AuthSheet } from "@/components/AuthSheet";
import { Button } from "@/components/Button";

export function UnsavedTableNotice({ onContinue }: { onContinue: () => void }) {
  const { revalidate, state } = useRevalidator();
  const retrying = state === "loading";
  return (
    <AuthSheet title="Este navegador não deixou abrir a mesa salva">
      <div className="grid gap-4">
        <p className="m-0 [font:400_var(--text-md)/1.55_var(--font-sans)]" role="alert">
          Isso acontece em janela anônima, com o armazenamento cheio ou bloqueado. Uma mesa que já
          estava salva aqui continua guardada. Sem salvar, tudo que você fizer agora some ao fechar
          a página.
        </p>
        <Button tone="primary" disabled={retrying} onClick={() => void revalidate()}>
          <IconRefresh aria-hidden="true" />
          {retrying ? "Tentando…" : "Tentar de novo"}
        </Button>
        <Button onClick={onContinue}>Continuar sem salvar</Button>
      </div>
    </AuthSheet>
  );
}
