import {
  IconCloudFog,
  IconDoorOff,
  IconRotateClockwise,
  IconSun,
  IconTrash,
} from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { waxColors } from "@/utils/tabletop/stage/canvasTheme";
import type { ToolId, ToolSettings } from "@/types/editor";
import { Choice, Range, inputClass } from "@/components/PaperControls";
import { Select } from "@/components/FormControls";
import { MAX_MAP_TEXT } from "@/utils/tabletop/model/schema";
import { StampOptions } from "./StampOptions";
import { familyOf, toolById } from "./ToolRail";
import { WAX_OPTIONS } from "./waxOptions";
import styles from "@/styles/tabletop.module.scss";
import { TextButton } from "@/components/TextButton";

export const DEFAULT_TOOL_SETTINGS: ToolSettings = {
  fogMode: "hide",
  fogShape: "brush",
  fogSize: 100,
  drawColor: waxColors[0].value,
  drawSize: 6,
  drawMode: "all",
  eraseMode: "piece",
  eraseSize: 16,
  templateShape: "circle",
  templateLabel: "",
  doorAction: "open",
  stampIcon: "x",
  stampColor: waxColors[1].value,
  templateKind: "area",
  triggerSoundId: "",
  mapText: "",
  textSize: 40,
  textColor: waxColors[0].value,
  shapeKind: "rectangle",
  shapeColor: waxColors[0].value,
  shapeFill: false,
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
  drawing?: DrawingActions;
  sounds?: readonly SoundOption[];
  onToolChange: (tool: ToolId) => void;
}

interface SoundOption {
  value: string;
  label: string;
}

export interface DrawingActions {
  color: string;
  onColor: (color: string) => void;
  onRotate: (degrees: number) => void;
  onRemove: () => void;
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

const DRAW_MODES = [
  { value: "all", label: "Para todos" },
  { value: "master", label: "Só para mim" },
  { value: "fade", label: "Some em 5 s" },
] as const;

const DOOR_ACTIONS = [
  { value: "open", label: "Abre e fecha" },
  { value: "lock", label: "Tranca" },
  { value: "secret", label: "Esconde" },
] as const;

const ERASE_MODES = [
  { value: "piece", label: "Pedaço" },
  { value: "stroke", label: "Traço inteiro" },
] as const;

const TEMPLATE_KINDS = [
  { value: "area", label: "Área de efeito" },
  { value: "trigger", label: "Gatilho" },
] as const;

const SHAPES = [
  { value: "rectangle", label: "Retângulo" },
  { value: "ellipse", label: "Círculo" },
  { value: "arrow", label: "Seta" },
  { value: "line", label: "Linha" },
] as const;

const FILLS = [
  { value: "outline", label: "Contorno" },
  { value: "fill", label: "Cheio" },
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
  sounds: readonly SoundOption[],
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
          <Choice
            label="Quem vê o traço"
            value={settings.drawMode}
            options={DRAW_MODES}
            onChange={(drawMode) => onChange({ drawMode })}
          />
          <Hint>Shift faz linha reta.</Hint>
        </>
      );
    case "erase":
      return (
        <>
          <Choice
            label="O que a borracha apaga"
            value={settings.eraseMode}
            options={ERASE_MODES}
            onChange={(eraseMode) => onChange({ eraseMode })}
          />
          <Size
            label="Tamanho da borracha"
            value={settings.eraseSize}
            min={4}
            max={80}
            onChange={(eraseSize) => onChange({ eraseSize })}
          />
          <span className={styles.toolOptionsRule} />
          <TextButton onClick={actions.clearDrawings}>
            <IconTrash aria-hidden="true" />
            Limpar tudo
          </TextButton>
        </>
      );
    case "template": {
      const trigger = settings.templateKind === "trigger";
      return (
        <>
          <Choice
            label="O que a área é"
            value={settings.templateKind}
            options={TEMPLATE_KINDS}
            onChange={(templateKind) => onChange({ templateKind })}
          />
          <Choice
            label="Forma da área"
            value={settings.templateShape}
            options={TEMPLATE_SHAPES}
            onChange={(templateShape) => onChange({ templateShape })}
          />
          <input
            className={inputClass}
            aria-label={trigger ? "Aviso do gatilho" : "Nome da próxima área"}
            placeholder={trigger ? "Aviso (a armadilha…)" : "Nome (Explosão…)"}
            maxLength={40}
            value={settings.templateLabel}
            onChange={(event) => onChange({ templateLabel: event.currentTarget.value })}
          />
          {trigger && (
            <Select
              compact
              aria-label="Som do gatilho"
              value={settings.triggerSoundId}
              options={[{ value: "", label: "Sem som" }, ...sounds]}
              onChange={(event) => onChange({ triggerSoundId: event.currentTarget.value })}
            />
          )}
          <Hint>
            {trigger
              ? "Invisível para os jogadores · avisa quando um token entra."
              : "Clique numa área para apagá-la."}
          </Hint>
        </>
      );
    }
    case "text":
      return (
        <>
          <input
            className={inputClass}
            aria-label="Texto a escrever no mapa"
            placeholder="Igreja, Rua das Flores…"
            maxLength={MAX_MAP_TEXT}
            value={settings.mapText}
            onChange={(event) => onChange({ mapText: event.currentTarget.value })}
          />
          <Size
            label="Tamanho da letra"
            value={settings.textSize}
            min={12}
            max={160}
            onChange={(textSize) => onChange({ textSize })}
          />
          <Choice
            label="Cor do texto"
            value={settings.textColor}
            options={WAX_OPTIONS}
            onChange={(textColor) => onChange({ textColor })}
            swatches
          />
          <Hint>Clique no mapa para escrever.</Hint>
        </>
      );
    case "shape":
      return (
        <>
          <Choice
            label="Forma"
            value={settings.shapeKind}
            options={SHAPES}
            onChange={(shapeKind) => onChange({ shapeKind })}
          />
          <Choice
            label="Cor da forma"
            value={settings.shapeColor}
            options={WAX_OPTIONS}
            onChange={(shapeColor) => onChange({ shapeColor })}
            swatches
          />
          {(settings.shapeKind === "rectangle" || settings.shapeKind === "ellipse") && (
            <Choice
              label="Preenchimento"
              value={settings.shapeFill ? "fill" : "outline"}
              options={FILLS}
              onChange={(fill) => onChange({ shapeFill: fill === "fill" })}
            />
          )}
          <Hint>Arraste no mapa para desenhar.</Hint>
        </>
      );
    case "door":
      return (
        <>
          <Choice
            label="O clique na porta"
            value={settings.doorAction}
            options={DOOR_ACTIONS}
            onChange={(doorAction) => onChange({ doorAction })}
          />
          <Hint>Arraste para traçar · porta trancada não abre · porta escondida não vai à TV.</Hint>
          <span className={styles.toolOptionsRule} />
          <TextButton onClick={actions.clearDoors}>
            <IconDoorOff aria-hidden="true" />
            Remover portas
          </TextButton>
        </>
      );
    case "measure":
      return <Hint>Arraste para medir · Alt solta da grade.</Hint>;
    case "stamp":
      return <StampOptions settings={settings} onChange={onChange} />;
    case "select":
    case "pan":
    case "token":
      return null;
  }
}

function DrawingOptions({ color, onColor, onRotate, onRemove }: DrawingActions) {
  return (
    <>
      <Choice
        label="Cor do traço"
        value={color}
        options={WAX_OPTIONS}
        onChange={onColor}
        swatches
      />
      <span className={styles.toolOptionsRule} />
      <TextButton onClick={() => onRotate(45)}>
        <IconRotateClockwise aria-hidden="true" />
        Girar
      </TextButton>
      <TextButton onClick={onRemove}>
        <IconTrash aria-hidden="true" />
        Apagar o traço
      </TextButton>
      <Hint>Arraste o traço para mover · Q e R giram.</Hint>
    </>
  );
}

export function ToolOptions({
  tool,
  settings,
  onChange,
  actions,
  drawing,
  sounds = [],
  onToolChange,
}: ToolOptionsProps) {
  const family = familyOf(tool);
  const content =
    tool === "select" && drawing ? (
      <DrawingOptions {...drawing} />
    ) : (
      optionsFor(tool, settings, onChange, actions, sounds)
    );
  return (
    content && (
      <div
        className={`${styles.toolOptionsStrip} max-md:inset-x-(--edge) max-md:bottom-[calc(var(--edge)+64px)] max-md:max-w-none`}
        role="group"
        aria-label="Opções da ferramenta"
        data-board-chrome
      >
        {family && (
          <>
            <Choice
              label={family.label}
              value={tool}
              options={family.tools.map((member) => ({
                value: member,
                label: toolById(member).label,
              }))}
              onChange={onToolChange}
            />
            <span className={styles.toolOptionsRule} />
          </>
        )}
        {content}
      </div>
    )
  );
}
