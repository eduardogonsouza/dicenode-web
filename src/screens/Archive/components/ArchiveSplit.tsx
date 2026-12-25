import { IconX } from "@tabler/icons-react";
import { createContext, useContext, type ReactNode } from "react";
import { Link } from "react-router";
import { ArchiveTile } from "@/components/ArchiveParts";

const ClosePath = createContext("/arquivo");
const CLOSED = { closed: true };

interface ArchiveSplitProps {
  list: ReactNode;
  detail: ReactNode;
  chosen: boolean;
  closePath: string;
}

export function ArchiveSplit({ list, detail, chosen, closePath }: ArchiveSplitProps) {
  return (
    <div
      className="grid grid-cols-1 items-start gap-5 min-w-0 lg:data-open:grid-cols-[minmax(0,1fr)_340px] min-[1361px]:data-open:grid-cols-[minmax(0,1fr)_400px]"
      data-open={Boolean(detail) || undefined}
    >
      <div className="grid grid-cols-1 gap-4 min-w-0">{list}</div>
      {detail && (
        <ClosePath value={closePath}>
          {chosen && (
            <Link
              to={closePath}
              state={CLOSED}
              className="lg:hidden fixed inset-0 z-19 bg-[#000000b3]"
              tabIndex={-1}
              aria-hidden="true"
            />
          )}
          <div
            className="min-w-0 overflow-y-auto overscroll-contain bg-surface border-line max-lg:not-data-chosen:hidden max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-20 max-lg:max-h-[86dvh] max-lg:border-t max-lg:rounded-t-lg lg:sticky lg:top-6 lg:max-h-[calc(100dvh-48px)] lg:border lg:rounded-lg [scrollbar-width:thin] [scrollbar-color:var(--line-strong)_transparent]"
            data-chosen={chosen || undefined}
          >
            {detail}
          </div>
        </ClosePath>
      )}
    </div>
  );
}

interface ArchiveDetailProps {
  name: string;
  art: ReactNode;
  children: ReactNode;
}

export function ArchiveDetail({ name, art, children }: ArchiveDetailProps) {
  return (
    <article aria-label={`Página de ${name}`}>
      <div className="relative h-[148px] border-b border-line">
        <ArchiveTile>{art}</ArchiveTile>
        <Link
          to={useContext(ClosePath)}
          state={CLOSED}
          className="absolute top-2.5 right-2.5 grid place-items-center size-8 pointer-coarse:size-11 text-text bg-raised border border-line-strong rounded-sm [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] hover:bg-hover-raised hover:border-muted focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 [&_svg]:size-4.5"
          aria-label="Fechar"
        >
          <IconX aria-hidden="true" />
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-4 p-4 md:p-5 max-lg:pb-[max(16px,env(safe-area-inset-bottom))]">
        {children}
      </div>
    </article>
  );
}

export function ArchiveActions({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-1 flex gap-2 -mx-4 -mb-4 px-4 pb-4 md:-mx-5 md:-mb-5 md:px-5 md:pb-5 pt-2 bg-surface [&>:first-child:not([aria-haspopup=menu][aria-label])]:flex-1">
      {children}
    </div>
  );
}
