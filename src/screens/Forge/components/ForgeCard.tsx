import { IconEye, IconEyeOff } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { ForgeThumb } from "@/components/ForgeGrid";
import { OptionsMenu, type MenuOption } from "@/components/OptionsMenu";
import { kindLabel } from "@/utils/forge/files";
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
    <li className="group relative grid grid-cols-1 content-start gap-2.5">
      <button
        type="button"
        className="block w-full aspect-[4/4.6] p-0 overflow-hidden text-left bg-surface border-0 rounded-xs [box-shadow:var(--shadow-md),0_0_0_1px_var(--line)] cursor-pointer [transition:filter_var(--duration-state)_var(--ease-out)] not-data-secret:hover:brightness-[0.82] data-secret:not-hover:[filter:brightness(.5)_saturate(.6)] focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:3px]"
        data-forge-card-thumb=""
        data-secret={document.shared ? undefined : ""}
        aria-label={`Abrir ${document.title}, ${kind}`}
        onClick={onOpen}
      >
        <span className="block size-full pointer-events-none" aria-hidden="true">
          <ForgeThumb document={document} />
        </span>
      </button>
      {options.length > 0 && (
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 has-data-popup-open:opacity-100 pointer-coarse:hidden [transition:opacity_var(--duration-state)_var(--ease-out)]">
          <OptionsMenu label={`Opções de ${document.title}`} options={options} square />
        </div>
      )}
      <div className="grid md:flex items-center gap-2 min-w-0">
        <p className="grid flex-1 min-w-0 m-0">
          <strong
            className="[font:600_var(--text-md)/1.35_var(--font-sans)] truncate"
            title={document.title}
          >
            {document.title}
          </strong>
          <span className="[font:400_var(--text-sm)/1.35_var(--font-sans)] text-muted truncate">
            {document.editable ? "Feito no editor" : kind}
          </span>
        </p>
        {children}
      </div>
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
    <button
      type="button"
      className="inline-flex flex-none items-center justify-center gap-[7px] h-11 md:h-8.5 md:pointer-coarse:h-11 px-3 [font:600_var(--text-sm)/1_var(--font-sans)] border rounded-sm cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] data-shared:text-text data-shared:bg-brand-soft data-shared:border-brand data-shared:hover:bg-[#b026ff40] not-data-shared:text-muted not-data-shared:not-hover:bg-raised not-data-shared:not-hover:border-line-strong not-data-shared:hover:bg-hover-raised not-data-shared:hover:border-muted disabled:cursor-progress focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 [&_svg]:size-[1.3em] data-shared:[&_svg]:text-brand-ink"
      data-shared={shared || undefined}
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
    </button>
  );
}
