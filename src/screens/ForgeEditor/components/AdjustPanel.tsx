import { Button } from "@/components/Button";
import type { AdjustKey, ImageAdjust } from "@/types/forge";
import { FORGE_EDITOR_PANEL_TITLE, FORGE_EDITOR_EMPTY } from "@/components/forgeEditorClasses";

const FORGE_EDITOR_ADJUST = [
  "flex flex-col gap-2.5 [&_label]:grid [&_label]:[grid-template-columns:82px_1fr_4ch] [&_label]:items-center [&_label]:gap-2",
  "[&_label]:[font:500_var(--text-sm)/1_var(--font-sans)] [&_input[type=range]]:[accent-color:var(--brand)] [&_output]:font-bold",
  "[&_output]:text-[length:var(--text-xs)] [&_output]:leading-none [&_output]:[font-family:var(--font-sans)]",
  "[&_output]:tabular-nums [&_output]:text-right",
].join(" ");

const FORGE_EDITOR_TOGGLES = "flex flex-wrap gap-1.5";

const FORGE_EDITOR_TOGGLE = [
  "h-8 py-0 px-2.5 [font:500_var(--text-sm)/1_var(--font-sans)] text-text border border-solid border-line rounded-sm",
  "cursor-pointer aria-pressed:text-brand-ink aria-pressed:bg-brand-soft aria-pressed:border-brand",
  "focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:1px]",
].join(" ");

const SLIDERS: readonly { key: AdjustKey; label: string; min: number; max: number }[] = [
  { key: "brightness", label: "Brilho", min: -100, max: 100 },
  { key: "contrast", label: "Contraste", min: -100, max: 100 },
  { key: "saturation", label: "Saturação", min: -100, max: 100 },
  { key: "hue", label: "Matiz", min: -180, max: 180 },
  { key: "blur", label: "Desfoque", min: 0, max: 100 },
  { key: "noise", label: "Granulado", min: 0, max: 400 },
  { key: "pixelate", label: "Pixelar", min: 1, max: 40 },
];

const TOGGLES: readonly { key: AdjustKey; label: string }[] = [
  { key: "sepia", label: "Sépia" },
  { key: "gray", label: "Preto e branco" },
  { key: "invert", label: "Inverter" },
  { key: "vintage", label: "Antigo" },
];

interface AdjustPanelProps {
  adjust: ImageAdjust | null;
  onAdjust: (key: AdjustKey, value: number | boolean) => void;
  onCommit: () => void;
  onReset: () => void;
}

export function AdjustPanel({ adjust, onAdjust, onCommit, onReset }: AdjustPanelProps) {
  return (
    <>
      <h2 className={FORGE_EDITOR_PANEL_TITLE}>Ajustes da imagem</h2>
      {adjust ? (
        <div className={FORGE_EDITOR_ADJUST}>
          {SLIDERS.map(({ key, label, min, max }) => (
            <label key={key}>
              {label}
              <input
                type="range"
                min={min}
                max={max}
                value={Number(adjust[key])}
                onChange={(event) => onAdjust(key, Number(event.currentTarget.value))}
                onPointerUp={onCommit}
                onKeyUp={onCommit}
              />
              <output>{Number(adjust[key])}</output>
            </label>
          ))}
          <div className={FORGE_EDITOR_TOGGLES}>
            {TOGGLES.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                className={FORGE_EDITOR_TOGGLE}
                aria-pressed={!!adjust[key]}
                onClick={() => onAdjust(key, !adjust[key])}
              >
                {label}
              </button>
            ))}
          </div>
          <Button tone="ghost" onClick={onReset}>
            Voltar ao original
          </Button>
        </div>
      ) : (
        <p className={FORGE_EDITOR_EMPTY}>
          Selecione uma camada de imagem para mudar brilho, cor e filtros. O fundo travado também
          aceita ajustes: clique nele na lista de camadas.
        </p>
      )}
    </>
  );
}
