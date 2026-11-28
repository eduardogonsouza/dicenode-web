import { Button } from "@/components/Button";
import type { AdjustKey, ImageAdjust } from "@/types/forge";
import styles from "@/styles/forgeEditor.module.scss";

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
      <h2 className={styles.forgeEditorPanelTitle}>Ajustes da imagem</h2>
      {adjust ? (
        <div className={styles.forgeEditorAdjust}>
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
          <div className={styles.forgeEditorToggles}>
            {TOGGLES.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                className={styles.forgeEditorToggle}
                aria-pressed={!!adjust[key]}
                onClick={() => onAdjust(key, !adjust[key])}
              >
                {label}
              </button>
            ))}
          </div>
          <Button tone="plain" onClick={onReset}>
            Voltar ao original
          </Button>
        </div>
      ) : (
        <p className={styles.forgeEditorEmpty}>
          Selecione uma camada de imagem para mudar brilho, cor e filtros. O fundo travado também
          aceita ajustes: clique nele na lista de camadas.
        </p>
      )}
    </>
  );
}
