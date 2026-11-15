import { IconCloudFog, IconDoorOff, IconEraser, IconSun } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { waxColors } from "@/utils/tabletop/stage/canvasTheme";
import type { ToolId, ToolSettings } from "@/types/editor";
import { Choice, Range } from "@/components/PaperControls";
import { StampOptions } from "./StampOptions";
import { WAX_OPTIONS } from "./waxOptions";
import styles from "@/styles/tabletop.module.scss";
import { TextButton } from "@/components/TextButton";

export const DEFAULT_TOOL_SETTINGS: ToolSettings = {
  fogMode: "hide",
  fogShape: "brush",
  fogSize: 100,
  drawColor: waxColors[0].value,
  drawSize: 6,
  templateShape: "circle",
  stampIcon: "x",
  stampColor: waxColors[1].value,
};

export interface SceneActions {
  coverFog: (hidden: boolean) => void;
  clearDrawings: () => void;
  clearDoors: () => void;
}

interface ToolOptionsProps {
  tool: ToolId;
  settings: ToolSettings;
  onChange: (patch: Partial<ToolSettings>) => void;
  actions: SceneActions;
}

interface SizeProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

const FOG_MODES = [
  { value: "hide", label: "Ocultar" },
  { value: "reveal", label: "Revelar" },
] as const;

const FOG_SHAPES = [
  { value: "brush", label: "Pincel" },
  { value: "rectangle", label: "Retângulo" },
  { value: "ellipse", label: "Elipse" },
] as const;

const TEMPLATE_SHAPES = [
  { value: "circle", label: "Círculo" },
  { value: "cone", label: "Cone" },
  { value: "line", label: "Linha" },
  { value: "square", label: "Quadrado" },
] as const;

function Size({ label, value, min, max, onChange }: SizeProps) {
  const [draft, setDraft] = useState(value);
  return (
    <span className={styles.toolOptionsSize}>
      <Range
        label={label}
        value={draft}
        min={min}
        max={max}
        step={1}
        onChange={setDraft}
        onCommit={onChange}
      />
      <span className={styles.toolOptionsSizeValue}>{draft}</span>
    </span>
  );
}

function Hint({ children }: { children: ReactNode }) {
  return <p className={styles.toolOptionsHint}>{children}</p>;
}

function optionsFor(
  tool: ToolId,
  settings: ToolSettings,
  onChange: ToolOptionsProps["onChange"],
  actions: SceneActions,
) {
  switch (tool) {
    case "fog":
      return (
        <>
          <Choice
            label="O que o pincel faz"
            value={settings.fogMode}
            options={FOG_MODES}
            onChange={(fogMode) => onChange({ fogMode })}
          />
          <Choice
            label="Forma da névoa"
            value={settings.fogShape}
            options={FOG_SHAPES}
            onChange={(fogShape) => onChange({ fogShape })}
          />
          {settings.fogShape === "brush" && (
            <Size
              label="Tamanho do pincel"
              value={settings.fogSize}
              min={20}
              max={400}
              onChange={(fogSize) => onChange({ fogSize })}
            />
          )}
          <span className={styles.toolOptionsRule} />
          <TextButton onClick={() => actions.coverFog(true)}>
            <IconCloudFog aria-hidden="true" />
            Cobrir tudo
          </TextButton>
          <TextButton onClick={() => actions.coverFog(false)}>
            <IconSun aria-hidden="true" />
            Limpar névoa
          </TextButton>
        </>
      );
    case "draw":
      return (
        <>
          <Choice
            label="Cor do lápis"
            value={settings.drawColor}
            options={WAX_OPTIONS}
            onChange={(drawColor) => onChange({ drawColor })}
            swatches
          />
          <Size
            label="Espessura do traço"
            value={settings.drawSize}
            min={2}
            max={30}
            onChange={(drawSize) => onChange({ drawSize })}
          />
          <span className={styles.toolOptionsRule} />
          <TextButton onClick={actions.clearDrawings}>
            <IconEraser aria-hidden="true" />
            Apagar desenhos
          </TextButton>
        </>
      );
    case "template":
      return (
        <>
          <Choice
            label="Forma da área"
            value={settings.templateShape}
            options={TEMPLATE_SHAPES}
            onChange={(templateShape) => onChange({ templateShape })}
          />
          <Hint>Clique numa área para apagá-la.</Hint>
        </>
      );
    case "door":
      return (
        <>
          <Hint>Arraste para traçar · clique na porta para abrir ou fechar.</Hint>
          <span className={styles.toolOptionsRule} />
          <TextButton onClick={actions.clearDoors}>
            <IconDoorOff aria-hidden="true" />
            Remover portas
          </TextButton>
        </>
      );
    case "token":
      return <Hint>Clique no mapa para colocar um token.</Hint>;
    case "measure":
      return <Hint>Arraste para medir · Alt solta da grade.</Hint>;
    case "stamp":
      return <StampOptions settings={settings} onChange={onChange} />;
    case "select":
    case "pan":
      return null;
  }
}

export function ToolOptions({ tool, settings, onChange, actions }: ToolOptionsProps) {
  const content = optionsFor(tool, settings, onChange, actions);
  return (
    content && (
      <div
        className={styles.toolOptionsStrip}
        role="group"
        aria-label="Opções da ferramenta"
        data-board-chrome
      >
        {content}
      </div>
    )
  );
}
