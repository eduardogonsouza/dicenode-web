import { IconEye, IconEyeOff } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Button } from "@/components/Button";
import { ForgeThumb } from "@/components/ForgeGrid";
import { OptionsMenu, type MenuOption } from "@/components/OptionsMenu";
import { kindLabel } from "@/utils/forge/files";
import { formatRelative } from "@/utils/format";
import type { ForgeDocument } from "@/types/forge";

interface ForgeCardProps {
  document: ForgeDocument;
  onOpen: () => void;
  options?: readonly MenuOption[];
  children?: ReactNode;
}

export function ForgeCard({ document, onOpen, options = [], children }: ForgeCardProps) {
  const kind = kindLabel(document.kind);
  return (
    <li className="grid grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr_auto] gap-2.5">
      <button
        type="button"
        className="block w-full aspect-[4/4.6] p-0 overflow-hidden text-left bg-surface border-0 rounded-xs [box-shadow:var(--shadow-md),0_0_0_1px_var(--line)] cursor-pointer [transition:opacity_var(--duration-state)_var(--ease-out),filter_var(--duration-state)_var(--ease-out)] not-data-secret:hover:brightness-[0.82] data-secret:opacity-45 data-secret:hover:opacity-80 focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:3px]"
        data-forge-card-thumb=""
        data-secret={document.shared ? undefined : ""}
        aria-label={`Abrir ${document.title}, ${kind}`}
        onClick={onOpen}
      >
        <span className="block size-full pointer-events-none" aria-hidden="true">
          <ForgeThumb document={document} />
        </span>
      </button>
      <div className="flex items-start gap-2">
        <p className="grid flex-1 gap-0.5 min-w-0 m-0">
          <b className="[font:600_var(--text-md)/1.3_var(--font-sans)] line-clamp-2 wrap-anywhere">
            {document.title}
          </b>
          <small className="[font:500_var(--text-xs)/1.4_var(--font-sans)] text-muted">
            {document.editable ? "Feito no editor" : kind} · {formatRelative(document.createdAt)}
          </small>
        </p>
        <OptionsMenu label={`Opções de ${document.title}`} options={options} square />
      </div>
      {children}
    </li>
  );
}

interface RevealButtonProps {
  document: ForgeDocument;
  pending: boolean;
  onToggle: () => void;
}

export function RevealButton({ document, pending, onToggle }: RevealButtonProps) {
  const { shared, title } = document;
  const RevealIcon = shared ? IconEye : IconEyeOff;
  return (
    <Button
      className={shared ? "bg-brand-soft border-brand" : ""}
      aria-label={
        shared
          ? `Revelado: ${title}. Esconder dos jogadores`
          : `Guardado: ${title}. Mostrar aos jogadores`
      }
      disabled={pending}
      onClick={onToggle}
    >
      <RevealIcon aria-hidden="true" />
      {shared ? "Revelado" : "Guardado"}
    </Button>
  );
}
