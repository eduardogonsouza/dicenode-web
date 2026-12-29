import { useEffect, useEffectEvent } from "react";
import { familyOf, TOOLS } from "@/components/ToolRail";
import type { EditorAction } from "@/types/editor";
import { takesTyping } from "@/utils/keys";

const POSE_SHORTCUTS = 4;

interface Shortcut {
  key: string;
  mod?: boolean;
  shift?: boolean;
  action: EditorAction;
  keys: string;
  label: string;
}

const NUDGE = 1;

export const SHORTCUTS: readonly Shortcut[] = [
  ...TOOLS.map(({ id, shortcut, label }) => {
    const family = familyOf(id);
    return {
      key: shortcut.toLowerCase(),
      action: { type: "tool", tool: id } as const,
      keys: shortcut,
      label: family ? `${family.label}: ${label.toLowerCase()}` : label,
    };
  }),
  ...Array.from({ length: POSE_SHORTCUTS }, (_, index) => ({
    key: String(index + 1),
    keys: String(index + 1),
    label: `Mostrar a imagem ${index + 1} do token selecionado`,
    action: { type: "tokenPose", index } as const,
  })),
  { key: "z", mod: true, action: { type: "undo" }, keys: "Ctrl+Z", label: "Desfazer" },
  {
    key: "z",
    mod: true,
    shift: true,
    action: { type: "redo" },
    keys: "Ctrl+Shift+Z",
    label: "Refazer",
  },
  { key: "y", mod: true, action: { type: "redo" }, keys: "Ctrl+Y", label: "Refazer" },
  { key: "k", mod: true, action: { type: "palette" }, keys: "Ctrl+K", label: "Buscar ações" },
  { key: "f", mod: true, action: { type: "find" }, keys: "Ctrl+F", label: "Achar um token" },
  { key: "a", mod: true, action: { type: "selectAll" }, keys: "Ctrl+A", label: "Selecionar tudo" },
  { key: "?", action: { type: "help" }, keys: "?", label: "Abrir esta lista de atalhos" },
  { key: "delete", action: { type: "delete" }, keys: "Delete", label: "Apagar a seleção" },
  { key: "backspace", action: { type: "delete" }, keys: "Backspace", label: "Apagar a seleção" },
  {
    key: "arrowup",
    action: { type: "nudge", dx: 0, dy: -NUDGE },
    keys: "↑",
    label: "Mover um quadro para cima",
  },
  {
    key: "arrowdown",
    action: { type: "nudge", dx: 0, dy: NUDGE },
    keys: "↓",
    label: "Mover um quadro para baixo",
  },
  {
    key: "arrowleft",
    action: { type: "nudge", dx: -NUDGE, dy: 0 },
    keys: "←",
    label: "Mover um quadro para a esquerda",
  },
  {
    key: "arrowright",
    action: { type: "nudge", dx: NUDGE, dy: 0 },
    keys: "→",
    label: "Mover um quadro para a direita",
  },
  { key: "escape", action: { type: "escape" }, keys: "Esc", label: "Tirar a seleção" },
  { key: "+", action: { type: "zoom", factor: 1.25 }, keys: "+", label: "Aproximar" },
  { key: "=", action: { type: "zoom", factor: 1.25 }, keys: "=", label: "Aproximar" },
  { key: "-", action: { type: "zoom", factor: 0.8 }, keys: "−", label: "Afastar" },
  { key: "0", action: { type: "resetView" }, keys: "0", label: "Ver o mapa inteiro" },
  {
    key: "c",
    action: { type: "frameSelection" },
    keys: "C",
    label: "Aproximar do que está selecionado",
  },
  {
    key: "n",
    action: { type: "toggleLabels" },
    keys: "N",
    label: "Mostrar ou esconder o nome dos tokens",
  },
  { key: "l", action: { type: "toggleLock" }, keys: "L", label: "Travar ou destravar a seleção" },
  {
    key: "w",
    action: { type: "nextVariant" },
    keys: "W",
    label: "Passar para a próxima imagem do token",
  },
  {
    key: "o",
    action: { type: "toggleVisible" },
    keys: "O",
    label: "Esconder ou mostrar a seleção para os jogadores",
  },
  {
    key: "q",
    action: { type: "rotate", degrees: -45 },
    keys: "Q",
    label: "Girar 45° para a esquerda",
  },
  {
    key: "r",
    action: { type: "rotate", degrees: 45 },
    keys: "R",
    label: "Girar 45° para a direita",
  },
  {
    key: "g",
    action: { type: "playerView" },
    keys: "G",
    label: "Ver o mapa com ou sem a névoa",
  },
  { key: "k", action: { type: "stopSound" }, keys: "K", label: "Parar todo o som" },
  { key: "c", mod: true, action: { type: "copy" }, keys: "Ctrl+C", label: "Copiar a seleção" },
  {
    key: "v",
    mod: true,
    action: { type: "paste" },
    keys: "Ctrl+V",
    label: "Colar onde está o mouse",
  },
];

const DIALOGS = '[role="dialog"], [role="alertdialog"]';
const COMPOSITES =
  '[role="menu"], [role="tablist"], [role="group"], [role="radiogroup"], [role="listbox"], [role="toolbar"]';

function ownedByWidget(event: KeyboardEvent) {
  if (event.defaultPrevented || !(event.target instanceof Element)) {
    return event.defaultPrevented;
  }
  if (event.target.closest(DIALOGS)) {
    return true;
  }
  return event.key.startsWith("Arrow") && event.target.closest(`input, ${COMPOSITES}`) !== null;
}

const REPEATABLE = new Set<EditorAction["type"]>(["nudge", "zoom", "undo", "redo"]);

function matchShortcut(
  event: Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "shiftKey" | "altKey">,
) {
  if (event.altKey) {
    return null;
  }
  const key = event.key.toLowerCase();
  const mod = event.ctrlKey || event.metaKey;
  const found = SHORTCUTS.find(
    (shortcut) =>
      shortcut.key === key &&
      Boolean(shortcut.mod) === mod &&
      (!shortcut.mod || Boolean(shortcut.shift) === event.shiftKey),
  );
  return found?.action ?? null;
}

export function useEditorShortcuts(onAction: (action: EditorAction) => void) {
  const handle = useEffectEvent((event: KeyboardEvent) => {
    const typing = event.target instanceof HTMLElement && takesTyping(event.target);
    if (event.isComposing || typing || ownedByWidget(event)) {
      return;
    }
    const action = matchShortcut(event);
    if (!action) {
      return;
    }
    event.preventDefault();
    if (!event.repeat || REPEATABLE.has(action.type)) {
      onAction(action);
    }
  });
  useEffect(() => {
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, []);
}
