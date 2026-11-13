import { IconRefresh, IconRestore, IconTrashX } from "@tabler/icons-react";
import type { QueryKey, UseQueryResult } from "@tanstack/react-query";
import { useState } from "react";
import { ConfirmDialog } from "@/components/Dialog";
import {
  deleteCampaign,
  deleteTabletop,
  restoreCampaign,
  restoreTabletop,
} from "@/features/campaigns/api";
import {
  queryKeys,
  useAction,
  useTrashedCampaigns,
  useTrashedTabletops,
} from "@/features/campaigns/queries";
import { deleteCharacter, restoreCharacter } from "@/features/characters/api";
import { characterKeys, useTrashedCharacters } from "@/features/characters/queries";
import { PageHeader } from "@/components/PageHeader";
import { describeError } from "@/lib/api/describeError";
import { formatDate } from "@/lib/format";
import sheet from "@/components/components.module.scss";
import type { TrashedItem } from "@/types/campaigns";
import styles from "../pages.module.scss";
import { TextButton } from "@/components/TextButton";
import { toast } from "sonner";

interface TrashSectionProps<T extends TrashedItem> {
  title: string;
  emptyText: string;
  query: UseQueryResult<T[]>;
  restore: (id: string) => Promise<unknown>;
  destroy: (id: string) => Promise<unknown>;
  restoreMessages?: Record<string, string>;
  invalidates?: readonly QueryKey[];
}

const CAMPAIGN_KEYS = [queryKeys.campaigns, queryKeys.trashedCampaigns, queryKeys.trashedTabletops];

function TrashSection<T extends TrashedItem>({
  title,
  emptyText,
  query,
  restore,
  destroy,
  restoreMessages,
  invalidates = CAMPAIGN_KEYS,
}: TrashSectionProps<T>) {
  const [destroying, setDestroying] = useState<T | null>(null);
  const restoreAction = useAction(restore, invalidates);
  const destroyAction = useAction(destroy, invalidates);
  const restoring = (id: string) => restoreAction.isPending && restoreAction.variables === id;

  return (
    <section aria-label={title}>
      <h2 className={sheet.sheetSectionTitle}>{title}</h2>
      {query.isPending && (
        <p className={sheet.sheetMuted} role="status">
          Abrindo a lixeira…
        </p>
      )}
      {query.isError && (
        <p className={sheet.sheetError} role="alert">
          {describeError(query.error)}{" "}
          <TextButton onClick={() => void query.refetch()}>
            <IconRefresh aria-hidden="true" />
            Tentar de novo
          </TextButton>
        </p>
      )}
      {query.data?.length === 0 && <p className={sheet.sheetMuted}>{emptyText}</p>}
      {query.data && query.data.length > 0 && (
        <ul className={sheet.sheetList}>
          {query.data.map((item) => (
            <li key={item.id} className={sheet.sheetRow}>
              <span className={sheet.sheetRowMain}>
                <span className={sheet.sheetRowName}>{item.name}</span>
                {item.deletedAt && (
                  <span className={sheet.sheetMuted}>
                    {" "}
                    · na lixeira desde {formatDate(item.deletedAt)}
                  </span>
                )}
              </span>
              <span className={sheet.sheetInlineActions}>
                <TextButton
                  disabled={restoring(item.id)}
                  onClick={() =>
                    restoreAction.mutate(item.id, {
                      onSuccess: () => toast(`${item.name} voltou da lixeira.`),
                    })
                  }
                >
                  <IconRestore aria-hidden="true" />
                  {restoring(item.id) ? "Restaurando…" : "Restaurar"}
                </TextButton>
                <TextButton onClick={() => setDestroying(item)}>
                  <IconTrashX aria-hidden="true" />
                  Excluir de vez
                </TextButton>
              </span>
            </li>
          ))}
        </ul>
      )}
      {restoreAction.isError && (
        <p className={sheet.sheetError} role="alert">
          {describeError(restoreAction.error, restoreMessages)}
        </p>
      )}
      <ConfirmDialog
        open={destroying !== null}
        onOpenChange={(open) => !open && setDestroying(null)}
        title="Excluir de vez?"
        description={destroying ? `"${destroying.name}" some para sempre. Isso não tem volta.` : ""}
        confirmLabel="Excluir de vez"
        pending={destroyAction.isPending}
        error={destroyAction.isError ? describeError(destroyAction.error) : null}
        onConfirm={() =>
          destroying &&
          destroyAction.mutate(destroying.id, { onSuccess: () => setDestroying(null) })
        }
      />
    </section>
  );
}

export function TrashPage() {
  const campaigns = useTrashedCampaigns();
  const tabletops = useTrashedTabletops();
  const characters = useTrashedCharacters();
  return (
    <>
      <PageHeader title="Lixeira" />
      <p className={styles.trashPageLede}>
        O que vai para a lixeira fica aqui até você restaurar ou excluir de vez.
      </p>
      <div className={`${sheet.sheetPaper} ${styles.trashPageSheet}`}>
        <TrashSection
          title="Campanhas"
          emptyText="Nenhuma campanha na lixeira."
          query={campaigns}
          restore={restoreCampaign}
          destroy={(id) => deleteCampaign(id, true)}
        />
        <TrashSection
          title="Mesas"
          emptyText="Nenhuma mesa na lixeira."
          query={tabletops}
          restore={restoreTabletop}
          destroy={(id) => deleteTabletop(id, true)}
          restoreMessages={{
            conflict:
              "A campanha dessa mesa já tem outra mesa ativa. Mande a outra para a lixeira antes.",
            not_found: "A campanha dessa mesa está na lixeira. Restaure a campanha primeiro.",
          }}
        />
        <TrashSection
          title="Fichas"
          emptyText="Nenhuma ficha na lixeira."
          query={characters}
          restore={restoreCharacter}
          destroy={(id) => deleteCharacter(id, true)}
          invalidates={[characterKeys.list, characterKeys.trash]}
        />
      </div>
    </>
  );
}
