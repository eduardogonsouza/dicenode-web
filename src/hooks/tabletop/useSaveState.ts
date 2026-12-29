import { useOnline } from "@/hooks/browser";
import type { SyncStatus } from "@/types/cloud";
import type { CloudControls, SaveStatus } from "@/types/editor";
import { SAVED_ON_ACCOUNT, SAVED_ON_BROWSER, SAVING } from "@/utils/saveLabels";

export interface SaveState {
  tone: "ok" | "busy" | "error";
  short: string;
  long: string;
  retry?: { label: string; run: () => void };
}

const BROWSER_STATES: Record<SaveStatus, SaveState> = {
  ok: { tone: "ok", short: SAVED_ON_BROWSER, long: SAVED_ON_BROWSER },
  failed: {
    tone: "error",
    short: "Não salvou",
    long: "Não deu para salvar. Tentando de novo.",
  },
  unavailable: {
    tone: "error",
    short: "Não salva aqui",
    long: "Este navegador não guarda a mesa.",
  },
};

const CLOUD_STATES: Record<SyncStatus, SaveState> = {
  synced: { tone: "ok", short: SAVED_ON_ACCOUNT, long: SAVED_ON_ACCOUNT },
  pending: { tone: "busy", short: "Falta salvar", long: "Falta salvar na conta." },
  syncing: { tone: "busy", short: SAVING, long: SAVING },
  failed: { tone: "error", short: "Não salvou", long: "Não salvou na conta." },
  conflict: {
    tone: "error",
    short: "Duas versões",
    long: "A mesa mudou em outra aba ou aparelho.",
  },
};

export function useSaveState(saveStatus: SaveStatus, cloud?: CloudControls): SaveState {
  const online = useOnline();
  if (saveStatus !== "ok" || !cloud) return BROWSER_STATES[saveStatus];
  const { status, pendingImages, onSyncNow } = cloud;
  if (status === "conflict") return CLOUD_STATES.conflict;
  const waiting = status === "pending" || status === "failed";
  if (!online && (waiting || pendingImages > 0)) {
    return {
      tone: "busy",
      short: "Sem internet",
      long: "Sem internet. A mesa salva quando voltar.",
    };
  }
  if (pendingImages > 0) {
    return { tone: "busy", short: SAVING, long: `Enviando imagens: ${pendingImages}` };
  }
  return waiting
    ? {
        ...CLOUD_STATES[status],
        retry: { label: status === "failed" ? "Tentar agora" : "Salvar agora", run: onSyncNow },
      }
    : CLOUD_STATES[status];
}
