import { PanelError } from "@/components/PanelText";
import type { HomebrewKind } from "@/types/ordem";
import { GUIDE_KINDS, GUIDES } from "@/utils/campaigns/homebrew/questions";
import { homebrewSpec } from "@/utils/catalog/source";
import { BrewNote } from "./BrewText";
import { BrewTile } from "./BrewTile";
import { BrewWindow } from "./BrewWindow";
import { KindIcon } from "./KindIcon";

interface KindWindowProps {
  open: boolean;
  creating: boolean;
  error: string | null;
  onClose: () => void;
  onPick: (kind: HomebrewKind) => void;
}

export function KindWindow({ open, creating, error, onClose, onPick }: KindWindowProps) {
  return (
    <BrewWindow
      wide
      open={open}
      title="O que você quer criar?"
      firstFocus="li button"
      onClose={onClose}
    >
      {error && (
        <PanelError className="mb-3" role="alert">
          {error}
        </PanelError>
      )}
      <ul className="grid gap-2 m-0 p-0 list-none md:grid-cols-3">
        {GUIDE_KINDS.map((kind) => (
          <li key={kind}>
            <BrewTile
              className={`
                grid w-full h-full min-h-[60px] rounded-md [&_svg]:size-7 [&_svg]:text-brand-ink
                max-md:grid-cols-[28px_minmax(0,1fr)] max-md:items-center max-md:gap-x-3.5 max-md:gap-y-0
                max-md:py-2 max-md:px-3.5 max-md:[&_svg]:row-span-2
                md:justify-items-start md:content-start md:gap-1.5 md:p-4
              `}
              disabled={creating}
              onClick={() => onPick(kind)}
            >
              <KindIcon kind={kind} />
              <strong className="self-end [font:700_var(--text-control)/1.35_var(--font-sans)]">
                {homebrewSpec(kind).singular}
              </strong>
              <BrewNote className="self-start">{GUIDES[kind].about}</BrewNote>
            </BrewTile>
          </li>
        ))}
      </ul>
    </BrewWindow>
  );
}
