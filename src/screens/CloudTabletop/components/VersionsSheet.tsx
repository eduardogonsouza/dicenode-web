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

const CLOUD_VERSIONS =
  "grid flex-1 content-start gap-(--space-6) min-h-0 overflow-y-auto pt-(--space-4) px-[22px] pb-(--space-8) max-md:px-4";
const CLOUD_VERSIONS_DAY =
  "grid gap-(--space-2) [&_h3]:m-0 [&_h3]:[font:600_var(--text-xs)/1.4_var(--font-sans)] [&_h3]:text-muted";
const CLOUD_VERSIONS_LIST = "m-0 p-0 list-none border border-line rounded-md";
const CLOUD_VERSIONS_ROW =
  "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-y-(--space-1) gap-x-(--space-4) py-(--space-3) px-(--space-4) not-first:border-t border-line max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-3 max-md:px-3.5";
const CLOUD_VERSIONS_REASON =
  "grid place-items-center size-10 text-muted bg-raised rounded-sm [&_svg]:size-5 max-md:hidden";
const CLOUD_VERSIONS_MAIN = "grid gap-0.5 min-w-0";
const CLOUD_VERSIONS_WHEN =
  "flex flex-wrap items-baseline gap-y-0.5 gap-x-2.5 [&_b]:[font-family:var(--font-stencil)] [&_b]:text-[length:var(--text-time)] [&_b]:font-normal [&_b]:leading-[1.1] [&_b]:tabular-nums [&_b]:text-text [&_span]:[font:600_var(--text-xs)/1.4_var(--font-sans)] [&_span]:text-muted";
const CLOUD_VERSIONS_SCENES =
  "line-clamp-2 [font:400_var(--text-sm)/1.45_var(--font-sans)] text-muted wrap-anywhere";
const CLOUD_VERSIONS_NOTE =
  "max-w-[60ch] m-0 [font:400_var(--text-sm)/1.5_var(--font-sans)] text-muted";

const REASONS: Record<TabletopVersion["reason"], { label: string; icon: Icon }> = {
  auto: { label: "Guardada automaticamente", icon: IconClockHour4 },
  overwritten: { label: "Guardada antes de ser substituída", icon: IconReplace },
  discarded: { label: "Cópia deixada de lado ao trocar de versão", icon: IconDevices },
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
    <li className={CLOUD_VERSIONS_ROW}>
      <span className={CLOUD_VERSIONS_REASON} aria-hidden="true">
        <ReasonIcon />
      </span>
      <span className={CLOUD_VERSIONS_MAIN}>
        <span className={CLOUD_VERSIONS_WHEN}>
          <b>{formatTime(version.savedAt)}</b>
          <span>{reason.label}</span>
        </span>
        <span className={CLOUD_VERSIONS_SCENES}>{scenesOf(version)}</span>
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
        As versões aparecem conforme a mesa é salva na conta.
      </EmptyState>
    );
  }
  return (
    <>
      {versionDays(versions).map(({ heading, versions: day }) => (
        <section key={heading} className={CLOUD_VERSIONS_DAY} aria-label={heading}>
          <h3>{heading}</h3>
          <ol className={CLOUD_VERSIONS_LIST}>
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
      <p className={CLOUD_VERSIONS_NOTE}>
        A nuvem guarda uma versão a cada 15 minutos de edição e sempre que uma versão substitui
        outra. Ficam as últimas 60.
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
        <div className={CLOUD_VERSIONS}>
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
