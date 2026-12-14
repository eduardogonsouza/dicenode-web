import { useMutation } from "@tanstack/react-query";
import {
  IconClockHour4,
  IconDevices,
  IconHistory,
  IconReplace,
  IconRestore,
  type Icon,
} from "@tabler/icons-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/Button";
import { ConfirmDialog, Dialog } from "@/components/Dialog";
import { EmptyState } from "@/components/EmptyState";
import { Notice } from "@/components/Notice";
import { describeError } from "@/api/describeError";
import { useTabletopVersions } from "@/hooks/tabletop/useTabletopVersions";
import type { TabletopVersion } from "@/types/cloud";
import { MissingAssetsError } from "@/utils/cloud/assets";
import { RestoreBlockedError, versionDays } from "@/utils/cloud/versions";
import { formatTime, plural } from "@/utils/format";
import styles from "@/styles/pages.module.scss";

const REASONS: Record<TabletopVersion["reason"], { label: string; icon: Icon }> = {
  auto: { label: "Guardada automaticamente", icon: IconClockHour4 },
  overwritten: { label: "Guardada antes de ser substituída", icon: IconReplace },
  discarded: { label: "Cópia de outra aba ou aparelho", icon: IconDevices },
};

interface Chosen {
  version: TabletopVersion;
  when: string;
}

interface VersionsSheetProps {
  tabletopId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRestore: (versionId: string) => Promise<void>;
}

function scenesOf({ sceneNames }: TabletopVersion) {
  if (sceneNames.length === 0) return "Sem cenas";
  return `${plural(sceneNames.length, "cena", "cenas")}: ${sceneNames.join(", ")}`;
}

function restoreError(error: Error) {
  if (error instanceof RestoreBlockedError || error instanceof MissingAssetsError) {
    return error.message;
  }
  return describeError(error, { not_found: "Esta versão não existe mais." });
}

function VersionRow({
  version,
  when,
  onChoose,
}: {
  version: TabletopVersion;
  when: string;
  onChoose: () => void;
}) {
  const reason = REASONS[version.reason];
  const ReasonIcon = reason.icon;
  return (
    <li
      className={`${styles.cloudVersionsRow} max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-3 max-md:px-3.5`}
    >
      <span className={`${styles.cloudVersionsReason} max-md:hidden`} aria-hidden="true">
        <ReasonIcon />
      </span>
      <span className={styles.cloudVersionsMain}>
        <span className={styles.cloudVersionsWhen}>
          <b>{formatTime(version.savedAt)}</b>
          <span>{reason.label}</span>
        </span>
        <span className={styles.cloudVersionsScenes}>{scenesOf(version)}</span>
      </span>
      <Button tone="secondary" aria-label={`Restaurar a mesa de ${when}`} onClick={onChoose}>
        <IconRestore aria-hidden="true" />
        Restaurar
      </Button>
    </li>
  );
}

function VersionList({
  versions,
  onChoose,
}: {
  versions: TabletopVersion[];
  onChoose: (chosen: Chosen) => void;
}) {
  if (versions.length === 0) {
    return (
      <EmptyState bare icon={IconHistory} title="Nenhuma versão guardada ainda">
        As versões aparecem conforme a mesa sobe para a nuvem.
      </EmptyState>
    );
  }
  return (
    <>
      {versionDays(versions).map(({ heading, versions: day }) => (
        <section key={heading} className={styles.cloudVersionsDay} aria-label={heading}>
          <h3>{heading}</h3>
          <ol className={styles.cloudVersionsList}>
            {day.map((version) => {
              const when = `${heading.toLowerCase()} às ${formatTime(version.savedAt)}`;
              return (
                <VersionRow
                  key={version.id}
                  version={version}
                  when={when}
                  onChoose={() => onChoose({ version, when })}
                />
              );
            })}
          </ol>
        </section>
      ))}
      <p className={styles.cloudVersionsNote}>
        A nuvem guarda uma versão a cada 15 minutos de edição e sempre que uma mesa substitui outra.
        Ficam as últimas 60.
      </p>
    </>
  );
}

export function VersionsSheet({ tabletopId, open, onOpenChange, onRestore }: VersionsSheetProps) {
  const versions = useTabletopVersions(tabletopId, open);
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const restore = useMutation({
    mutationFn: (version: TabletopVersion) => onRestore(version.id),
    onSuccess: () => {
      setChosen(null);
      onOpenChange(false);
      toast("Mesa restaurada. A de antes ficou em Versões anteriores.");
    },
  });

  const closeConfirm = (next: boolean) => {
    if (next || restore.isPending) return;
    setChosen(null);
    restore.reset();
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange} title="Versões anteriores" side>
        <div className={`${styles.cloudVersions} max-md:px-4`}>
          {versions.isPending && <Notice tone="status">Buscando as versões guardadas…</Notice>}
          {versions.isError && (
            <Notice tone="alert" onRetry={() => void versions.refetch()}>
              {describeError(versions.error)}
            </Notice>
          )}
          {versions.isSuccess && (
            <VersionList versions={versions.data.versions} onChoose={setChosen} />
          )}
        </div>
      </Dialog>
      <ConfirmDialog
        open={chosen !== null}
        onOpenChange={closeConfirm}
        title={chosen ? `Restaurar a mesa de ${chosen.when}?` : ""}
        description="A mesa volta a ficar como estava nesse momento, para você e para os jogadores. A mesa de agora fica guardada nesta lista, então dá para voltar atrás."
        confirmLabel="Restaurar"
        pending={restore.isPending}
        error={restore.isError ? restoreError(restore.error) : null}
        onConfirm={() => chosen && restore.mutate(chosen.version)}
      />
    </>
  );
}
