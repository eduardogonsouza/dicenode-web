import { IconMinus, IconPlus } from "@tabler/icons-react";
import { Button } from "@/components/Button";
import { ForgeEditorDark } from "@/components/ForgeEditorParts";
import { FONTS } from "@/utils/forge/editor/fonts";
import type { EditorEngine } from "@/utils/forge/editor/engine";
import type { PropKey, SelectionInfo } from "@/types/forge";

const FACES = [
  { family: "Caveat", label: "Manuscrita" },
  { family: "Special Elite", label: "Máquina" },
  { family: "IM Fell English", label: "Antiga" },
  { family: "Old Standard TT", label: "Jornal" },
];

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

function facesFor(family: string | null) {
  const current = FONTS.find((font) => font.family === family);
  return !current || FACES.some((face) => face.family === family) ? FACES : [...FACES, current];
}

function Divider() {
  return <span className="w-px h-5.5 mx-1.5 bg-line-strong max-md:hidden" aria-hidden="true" />;
}

interface QuickBarProps {
  engine: EditorEngine;
  selection: SelectionInfo;
  name: string;
}

export function QuickBar({ engine, selection, name }: QuickBarProps) {
  const change = (prop: PropKey, value: string | number) => {
    engine.setProperty(prop, value);
    engine.commitProperty("Mudar texto");
  };
  const { fontSize } = selection;

  return (
    <ForgeEditorDark
      as="div"
      className="flex flex-wrap items-center justify-center gap-1 max-w-full p-2"
      role="toolbar"
      aria-label="Texto escolhido"
    >
      <strong className="max-w-[20ch] overflow-hidden text-ellipsis whitespace-nowrap">
        {name}
      </strong>
      <Divider />
      {facesFor(selection.fontFamily).map(({ family, label }) => (
        <Button
          key={family}
          className="min-h-[var(--control-height,32px)] px-3 font-normal text-[length:var(--text-control)] rounded-sm aria-pressed:bg-brand-soft aria-pressed:border-brand"
          style={{ fontFamily: family }}
          aria-pressed={selection.fontFamily === family}
          onClick={() => change("fontFamily", family)}
        >
          {label}
        </Button>
      ))}
      <Divider />
      <Button
        tone="ghost"
        className="w-[var(--control-height,32px)] min-h-[var(--control-height,32px)] px-0"
        aria-label="Diminuir letra"
        disabled={fontSize <= SIZE_MIN}
        onClick={() => change("fontSize", Math.max(SIZE_MIN, fontSize - SIZE_STEP))}
      >
        <IconMinus aria-hidden="true" />
      </Button>
      <output
        className="[font:400_var(--text-control)/1_var(--font-stencil)] text-center"
        aria-label="Tamanho da letra"
      >
        {fontSize}
      </output>
      <Button
        tone="ghost"
        className="w-[var(--control-height,32px)] min-h-[var(--control-height,32px)] px-0"
        aria-label="Aumentar letra"
        disabled={fontSize >= SIZE_MAX}
        onClick={() => change("fontSize", Math.min(SIZE_MAX, fontSize + SIZE_STEP))}
      >
        <IconPlus aria-hidden="true" />
      </Button>
      <Divider />
      <span
        className="flex items-center gap-1 pointer-coarse:-mx-[7px] pointer-coarse:gap-0"
        role="group"
        aria-label="Tinta"
      >
        {INKS.map(({ color, label }) => (
          <button
            key={color}
            type="button"
            className="group grid place-items-center min-w-7.5 min-h-7.5 p-0 cursor-pointer pointer-coarse:min-w-11 pointer-coarse:min-h-11 focus-visible:[outline:2px_solid_var(--brand)] focus-visible:rounded-sm"
            aria-label={`Tinta ${label.toLowerCase()}`}
            aria-pressed={selection.fill === color}
            onClick={() => change("fill", color)}
          >
            <span
              className="block size-7.5 rounded-full [box-shadow:inset_0_0_0_1.5px_#fff5] group-aria-pressed:[outline:2px_solid_var(--brand)] group-aria-pressed:outline-offset-2"
              style={{ background: color }}
              aria-hidden="true"
            />
          </button>
        ))}
      </span>
    </ForgeEditorDark>
  );
}
