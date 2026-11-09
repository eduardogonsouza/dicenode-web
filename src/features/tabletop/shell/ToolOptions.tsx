import { Slider } from "@base-ui/react/slider";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import type { ReactNode } from "react";
import { waxColors } from "@/features/tabletop/stage/canvasTheme";
import type { ToolId, ToolSettings } from "@/types/editor";
import styles from "./ToolOptions.module.css";

export const DEFAULT_TOOL_SETTINGS: ToolSettings = {
  fogMode: "hide",
  fogShape: "brush",
  fogSize: 100,
  drawColor: waxColors[0].value,
  drawSize: 6,
  templateShape: "circle",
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

interface ChoiceProps<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: ReactNode; name?: string }[];
  onChange: (value: T) => void;
  swatches?: boolean;
}

interface SizeProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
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

const WAX_OPTIONS = waxColors.map(({ name, value }) => ({
  value: value as string,
  name,
  label: <span className={styles.swatch} style={{ background: value }} />,
}));

function Choice<T extends string>({ label, value, options, onChange, swatches }: ChoiceProps<T>) {
  return (
    <ToggleGroup
      className={styles.choice}
      data-swatches={swatches || undefined}
      aria-label={label}
      value={[value]}
      onValueChange={(next) => {
        const [picked] = next;
        if (picked) {
          onChange(picked as T);
        }
      }}
    >
      {options.map((option) => (
        <Toggle
          key={option.value}
          value={option.value}
          aria-label={option.name}
          className={swatches ? styles.swatchItem : styles.choiceItem}
        >
          {option.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

function Size({ label, value, min, max, step, onChange }: SizeProps) {
  return (
    <Slider.Root
      className={styles.size}
      value={value}
      min={min}
      max={max}
      step={step}
      onValueChange={onChange}
    >
      <Slider.Control className={styles.sizeControl}>
        <Slider.Track className={styles.sizeTrack}>
          <Slider.Indicator className={styles.sizeIndicator} />
          <Slider.Thumb className={styles.sizeThumb} aria-label={label} />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  );
}

function Action({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" className={styles.action} onClick={onClick}>
      {children}
    </button>
  );
}

function Hint({ children }: { children: ReactNode }) {
  return <p className={styles.hint}>{children}</p>;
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
              step={10}
              onChange={(fogSize) => onChange({ fogSize })}
            />
          )}
          <span className={styles.rule} />
          <Action onClick={() => actions.coverFog(true)}>Cobrir tudo</Action>
          <Action onClick={() => actions.coverFog(false)}>Limpar névoa</Action>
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
            step={1}
            onChange={(drawSize) => onChange({ drawSize })}
          />
          <span className={styles.rule} />
          <Action onClick={actions.clearDrawings}>Apagar desenhos</Action>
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
          <span className={styles.rule} />
          <Action onClick={actions.clearDoors}>Remover portas</Action>
        </>
      );
    case "token":
      return <Hint>Clique no mapa para colocar um token.</Hint>;
    case "measure":
      return <Hint>Arraste para medir · Alt solta da grade.</Hint>;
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
        className={styles.strip}
        role="group"
        aria-label="Opções da ferramenta"
        data-board-chrome
      >
        {content}
      </div>
    )
  );
}
