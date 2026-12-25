import {
  IconCopy,
  IconEye,
  IconEyeOff,
  IconFlipHorizontal,
  IconFlipVertical,
  IconId,
  IconListNumbers,
  IconLock,
  IconLockOpen,
  IconRotateClockwise,
  IconTrash,
  type TablerIcon,
} from "@tabler/icons-react";
import type { ComponentProps, ElementType } from "react";
import { Link } from "react-router";
import { Tooltip } from "@/components/Tooltip";
import type { EditorAction } from "@/types/editor";
import type { TokenEntity } from "@/types/tabletop";

interface TokenActionsProps {
  token: TokenEntity;
  onAction: (action: EditorAction) => void;
  onAddToInitiative: () => void;
  onDuplicate: () => void;
}

function ActionTile({
  as: Box = "button",
  icon: Icon,
  name,
  label,
  ...props
}: ComponentProps<"button"> &
  Partial<Pick<ComponentProps<typeof Link>, "to" | "target" | "rel">> & {
    as?: ElementType;
    icon: TablerIcon;
    name: string;
    label: string;
  }) {
  return (
    <Tooltip label={label}>
      <Box
        className="grid justify-items-center content-center gap-1 min-w-0 min-h-[52px] p-0 [font:600_var(--text-xs)/1.35_var(--font-sans)] whitespace-nowrap no-underline text-text bg-raised border border-line-strong rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] hover:bg-hover-raised hover:border-muted focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 [&_svg]:size-[18px]"
        aria-label={label}
        {...props}
      >
        <Icon aria-hidden="true" stroke={1.8} />
        <span aria-hidden="true">{name}</span>
      </Box>
    </Tooltip>
  );
}

export function TokenActions({
  token,
  onAction,
  onAddToInitiative,
  onDuplicate,
}: TokenActionsProps) {
  return (
    <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Ações do token">
      <ActionTile
        type="button"
        icon={token.visible ? IconEyeOff : IconEye}
        name={token.visible ? "Esconder" : "Mostrar"}
        label={token.visible ? "Esconder dos jogadores" : "Mostrar aos jogadores"}
        onClick={() => onAction({ type: "toggleVisible" })}
      />
      <ActionTile
        type="button"
        icon={IconListNumbers}
        name="Ação"
        label="Pôr na ordem de ação"
        onClick={onAddToInitiative}
      />
      <ActionTile
        type="button"
        icon={token.locked ? IconLockOpen : IconLock}
        name={token.locked ? "Destravar" : "Travar"}
        label={token.locked ? "Destravar" : "Travar no lugar"}
        onClick={() => onAction({ type: "toggleLock" })}
      />
      <ActionTile
        type="button"
        icon={IconRotateClockwise}
        name="Girar"
        label="Girar"
        onClick={() => onAction({ type: "rotate", degrees: 45 })}
      />
      <ActionTile
        type="button"
        icon={IconFlipVertical}
        name="Espelhar"
        label="Espelhar"
        onClick={() => onAction({ type: "mirror", axis: "mirrorX" })}
      />
      <ActionTile
        type="button"
        icon={IconFlipHorizontal}
        name="Virar"
        label="Virar de ponta-cabeça"
        onClick={() => onAction({ type: "mirror", axis: "mirrorY" })}
      />
      {token.characterId ? (
        <ActionTile
          as={Link}
          to={`/fichas/${token.characterId}`}
          target="_blank"
          rel="noreferrer"
          icon={IconId}
          name="Abrir ficha"
          label="Abrir ficha"
        />
      ) : (
        <ActionTile
          type="button"
          icon={IconCopy}
          name="Duplicar"
          label="Duplicar"
          onClick={onDuplicate}
        />
      )}
      <ActionTile
        type="button"
        icon={IconTrash}
        name="Apagar"
        label="Apagar"
        onClick={() => onAction({ type: "delete" })}
      />
    </div>
  );
}
