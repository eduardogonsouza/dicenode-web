import {
  IconFolder,
  IconIdBadge2,
  IconInfoCircle,
  IconMap2,
  IconRestore,
  type Icon,
} from "@tabler/icons-react";
import { Button } from "@/components/Button";
import { OptionsMenu } from "@/components/OptionsMenu";
import type { TrashEntry, TrashKind } from "@/utils/trash/entries";
import { PanelError } from "@/components/PanelText";

const KIND_LABEL: Record<TrashKind, string> = {
  campaign: "Campanha",
  tabletop: "Mesa",
  character: "Agente",
};

const KIND_ICON: Record<TrashKind, Icon> = {
  campaign: IconFolder,
  tabletop: IconMap2,
  character: IconIdBadge2,
};

interface TrashRowProps {
  entry: TrashEntry;
  restoring: boolean;
  error: string | null;
  onRestore: () => void;
  onRestoreWithCampaign: () => void;
  onDestroy: () => void;
}

function Countdown({ entry: { daysLeft, soon } }: { entry: TrashEntry }) {
  return (
    <span
      data-soon={soon || undefined}
      className="flex-none [font:400_var(--text-md)/1.45_var(--font-sans)] whitespace-nowrap not-data-soon:text-muted data-soon:text-danger"
    >
      <b className="[font:400_var(--text-xl)/1_var(--font-stencil)] not-in-data-soon:text-text">
        {daysLeft}
      </b>{" "}
      {daysLeft === 1 ? "dia" : "dias"}
    </span>
  );
}

function BlockNote({ entry, onRestoreWithCampaign, restoring }: TrashRowProps) {
  if (!entry.block) return null;
  return (
    <p className="basis-full flex items-start gap-2 m-0 py-2 px-2.5 [font:400_var(--text-md)/1.5_var(--font-sans)] text-text border border-dashed border-line rounded-sm [&>svg]:flex-none [&>svg]:size-4.5 [&>svg]:mt-0.5 [&_[data-text-button]]:ml-1.5 wrap-anywhere">
      <IconInfoCircle aria-hidden="true" />
      {entry.block.reason === "campaign-trashed" ? (
        <span>
          A campanha dela também está na lixeira.{" "}
          <Button tone="secondary" disabled={restoring} onClick={onRestoreWithCampaign}>
            {restoring ? "Restaurando…" : "Restaurar a campanha junto"}
          </Button>
        </span>
      ) : (
        <span>
          {entry.block.campaignName} já tem outra mesa ativa. Mande a outra para a lixeira antes de
          restaurar esta.
        </span>
      )}
    </p>
  );
}

export function TrashRow(props: TrashRowProps) {
  const { entry, restoring, error, onRestore, onDestroy } = props;
  const KindIcon = KIND_ICON[entry.kind];
  return (
    <li className="flex flex-wrap items-center gap-2.5 md:gap-3.5 min-h-17 py-3 not-first:border-t not-first:border-line">
      <span
        className="grid flex-none place-items-center size-11.5 text-muted [background:linear-gradient(160deg,var(--line-strong),var(--color-carbon))] border-2 border-line rounded-full [&_svg]:size-[45%]"
        aria-hidden="true"
      >
        <KindIcon />
      </span>
      <span className="grid flex-1 min-w-0">
        <strong className="[font:600_var(--text-lg)/1.35_var(--font-sans)] wrap-anywhere">
          {entry.name}
        </strong>
        <span className="[font:400_var(--text-sm)/1.35_var(--font-sans)] text-muted wrap-anywhere">
          {KIND_LABEL[entry.kind]}
          <span className="max-md:hidden"> · {entry.detail}</span>
        </span>
      </span>
      <Countdown entry={entry} />
      <Button
        tone="secondary"
        className="max-md:px-3 max-md:[&_svg]:hidden"
        disabled={restoring || entry.block !== null}
        onClick={onRestore}
      >
        <IconRestore aria-hidden="true" />
        {restoring && !entry.block ? "Restaurando…" : "Restaurar"}
      </Button>
      <OptionsMenu
        label={`Mais ações para ${entry.name}`}
        triggerClassName="grid flex-none place-items-center w-8 h-[max(40px,var(--control-height,0px))] -mx-1.5 text-muted bg-transparent border-0 rounded-sm cursor-pointer [&_svg]:size-5 hover:text-text hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-1"
        options={[{ label: "Excluir de vez", onSelect: onDestroy, danger: true }]}
      />
      <BlockNote {...props} />
      {error && (
        <PanelError className="basis-full m-0" role="alert">
          {error}
        </PanelError>
      )}
    </li>
  );
}
