import { IconArrowBackUp, IconArrowLeft } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { Tooltip } from "@/components/Tooltip";
import { keyLabel } from "@/utils/keys";
import { PageTitle } from "@/components/PageHeader";

interface TopBarProps {
  title: string;
  back: { label: string; to: string };
  canUndo: boolean;
  activeIsLive: boolean;
  scene: ReactNode;
  air: ReactNode;
  menu: ReactNode;
  onUndo: () => void;
}

const UNDO_KEYS = "Ctrl+Z";

export function TopBar({
  title,
  back,
  canUndo,
  activeIsLive,
  scene,
  air,
  menu,
  onUndo,
}: TopBarProps) {
  return (
    <header className="absolute inset-x-0 top-0 z-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 h-(--bar) px-3 bg-bg border-b border-line max-md:gap-2 max-md:px-2">
      <PageTitle title={`Mesa: ${title}${activeIsLive ? " · ● no ar" : ""}`} />
      <h1 className="sr-only">{title}</h1>
      <div className="flex items-center gap-2 min-w-0 max-md:gap-1">
        <Tooltip label={`Voltar para ${back.label}`}>
          <Link
            to={back.to}
            className={buttonClass(
              "ghost",
              "flex-none w-10 pointer-coarse:w-11 px-0 [&_svg]:size-5",
            )}
            aria-label={`Voltar para ${back.label}`}
          >
            <IconArrowLeft aria-hidden="true" />
          </Link>
        </Tooltip>
        {scene}
        <Tooltip
          label={
            <>
              Desfazer<kbd>{keyLabel(UNDO_KEYS)}</kbd>
            </>
          }
        >
          <Button
            tone="ghost"
            className="flex-none w-10 pointer-coarse:w-11 px-0 [&_svg]:size-5"
            aria-label="Desfazer"
            aria-disabled={!canUndo || undefined}
            aria-keyshortcuts="Control+Z"
            onClick={canUndo ? onUndo : undefined}
          >
            <IconArrowBackUp aria-hidden="true" />
          </Button>
        </Tooltip>
      </div>
      <div className="flex items-center justify-end gap-2 min-w-0">
        {air}
        {menu}
      </div>
    </header>
  );
}
