import {
  IconBrush,
  IconCircle,
  IconPhoto,
  IconSquare,
  IconTypography,
  type Icon,
} from "@tabler/icons-react";
import { ForgeEditorDark } from "@/components/ForgeEditorParts";

export type AddKind = "text" | "image" | "shape" | "brush" | "stamp";

const PIECES: readonly { kind: AddKind; label: string; icon: Icon }[] = [
  { kind: "text", label: "Texto", icon: IconTypography },
  { kind: "image", label: "Imagem", icon: IconPhoto },
  { kind: "shape", label: "Forma", icon: IconSquare },
  { kind: "brush", label: "Pincel", icon: IconBrush },
  { kind: "stamp", label: "Carimbo", icon: IconCircle },
];

interface AddDockProps {
  brushing: boolean;
  onAdd: (kind: AddKind) => void;
}

export function AddDock({ brushing, onAdd }: AddDockProps) {
  return (
    <ForgeEditorDark
      as="div"
      className="flex gap-0.5 p-[5px] max-md:w-full"
      role="toolbar"
      aria-label="Acrescentar"
    >
      {PIECES.map(({ kind, label, icon: Glyph }) => (
        <button
          key={kind}
          type="button"
          className="grid flex-1 content-center justify-items-center gap-[5px] min-w-0 h-13.5 px-1 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted border border-solid border-transparent rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] [&_svg]:size-[21px] md:min-w-19.5 not-aria-pressed:hover:text-text not-aria-pressed:hover:bg-hover aria-pressed:text-text aria-pressed:bg-brand-soft aria-pressed:border-brand focus-visible:[outline:2px_solid_var(--brand)] focus-visible:-outline-offset-2"
          aria-pressed={kind === "brush" ? brushing : undefined}
          onClick={() => onAdd(kind)}
        >
          <Glyph aria-hidden="true" />
          {label}
        </button>
      ))}
    </ForgeEditorDark>
  );
}
