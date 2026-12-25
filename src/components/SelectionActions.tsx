import {
  IconAdjustmentsHorizontal,
  IconEye,
  IconEyeOff,
  IconFlipHorizontal,
  IconFlipVertical,
  IconLock,
  IconLockOpen,
  IconRotateClockwise,
  IconTrash,
} from "@tabler/icons-react";
import { TextButton } from "@/components/TextButton";
import type { EditorAction } from "@/types/editor";
import type { ObjectEntity, TokenEntity } from "@/types/tabletop";

interface SelectionActionsProps {
  entities: readonly (TokenEntity | ObjectEntity)[];
  onMore?: () => void;
  onAction: (action: EditorAction) => void;
}

export function SelectionActions({ entities, onMore, onAction }: SelectionActionsProps) {
  const anyHidden = entities.some((entity) => !entity.visible);
  const anyUnlocked = entities.some((entity) => !entity.locked);

  return (
    <>
      <TextButton onClick={() => onAction({ type: "mirror", axis: "mirrorX" })}>
        <IconFlipVertical aria-hidden="true" />
        Espelhar
      </TextButton>
      <TextButton onClick={() => onAction({ type: "mirror", axis: "mirrorY" })}>
        <IconFlipHorizontal aria-hidden="true" />
        Virar de ponta-cabeça
      </TextButton>
      <TextButton onClick={() => onAction({ type: "toggleVisible" })}>
        {anyHidden ? <IconEye aria-hidden="true" /> : <IconEyeOff aria-hidden="true" />}
        {anyHidden ? "Mostrar aos jogadores" : "Esconder dos jogadores"}
      </TextButton>
      <TextButton onClick={() => onAction({ type: "toggleLock" })}>
        {anyUnlocked ? <IconLock aria-hidden="true" /> : <IconLockOpen aria-hidden="true" />}
        {anyUnlocked ? "Travar" : "Destravar"}
      </TextButton>
      <TextButton onClick={() => onAction({ type: "rotate", degrees: 45 })}>
        <IconRotateClockwise aria-hidden="true" />
        Girar
      </TextButton>
      {onMore && (
        <TextButton onClick={onMore}>
          <IconAdjustmentsHorizontal aria-hidden="true" />
          Mais opções
        </TextButton>
      )}
      <TextButton onClick={() => onAction({ type: "delete" })}>
        <IconTrash aria-hidden="true" />
        Apagar
      </TextButton>
    </>
  );
}
