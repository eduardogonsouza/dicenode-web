import { IconMinus, IconPlus } from "@tabler/icons-react";
import { ForgeEditorDark, ForgeEditorIcon } from "@/components/ForgeEditorParts";
import { Select } from "@/components/FormControls";
import { FONTS } from "@/utils/forge/editor/fonts";
import type { EditorEngine } from "@/utils/forge/editor/engine";
import type { PropKey, SelectionInfo } from "@/types/forge";

const FONT_OPTIONS = FONTS.map(({ family, label }) => ({ value: family, label }));

const INKS = [
  { color: "#263056", label: "Azul de caneta" },
  { color: "#1d1a17", label: "Preta" },
  { color: "#8c2b22", label: "Vermelha" },
  { color: "#2f5a41", label: "Verde" },
  { color: "#6b4a21", label: "Sépia" },
];

const SIZE_STEP = 2;
const SIZE_MIN = 4;
const SIZE_MAX = 600;

interface QuickBarProps {
  engine: EditorEngine;
  selection: SelectionInfo;
}

export function QuickBar({ engine, selection }: QuickBarProps) {
  const change = (prop: PropKey, value: string | number) => {
    engine.setProperty(prop, value);
    engine.commitProperty("Mudar texto");
  };
  const { fontSize } = selection;

  return (
    <ForgeEditorDark
      as="div"
      className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 max-w-full p-2"
      role="toolbar"
      aria-label="Texto escolhido"
    >
      <Select
        compact
        className="w-[170px]"
        aria-label="Letra"
        options={FONT_OPTIONS}
        value={selection.fontFamily ?? ""}
        onChange={(event) => change("fontFamily", event.currentTarget.value)}
      />
      <span className="flex items-center gap-1">
        <ForgeEditorIcon
          label="Diminuir letra"
          disabled={fontSize <= SIZE_MIN}
          onClick={() => change("fontSize", Math.max(SIZE_MIN, fontSize - SIZE_STEP))}
        >
          <IconMinus aria-hidden="true" />
        </ForgeEditorIcon>
        <output
          className="min-w-9 [font:400_var(--text-lg)/1_var(--font-stencil)] text-center"
          aria-label="Tamanho da letra"
        >
          {fontSize}
        </output>
        <ForgeEditorIcon
          label="Aumentar letra"
          disabled={fontSize >= SIZE_MAX}
          onClick={() => change("fontSize", Math.min(SIZE_MAX, fontSize + SIZE_STEP))}
        >
          <IconPlus aria-hidden="true" />
        </ForgeEditorIcon>
      </span>
      <span className="flex items-center gap-1" role="group" aria-label="Tinta">
        {INKS.map(({ color, label }) => (
          <button
            key={color}
            type="button"
            className="group grid place-items-center min-w-8.5 min-h-8.5 p-0 cursor-pointer focus-visible:[outline:2px_solid_var(--brand)] focus-visible:rounded-sm"
            aria-label={`Tinta ${label.toLowerCase()}`}
            aria-pressed={selection.fill === color}
            onClick={() => change("fill", color)}
          >
            <span
              className="block size-6.5 rounded-full [box-shadow:inset_0_0_0_1.5px_#fff5] group-aria-pressed:[outline:2px_solid_var(--brand)] group-aria-pressed:outline-offset-2"
              style={{ background: color }}
              aria-hidden="true"
            />
          </button>
        ))}
      </span>
    </ForgeEditorDark>
  );
}
