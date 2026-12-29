import {
  IconArrowNarrowRight,
  IconBell,
  IconBrush,
  IconCircle,
  IconCircleDashed,
  IconCloudFog,
  IconCone,
  IconDoor,
  IconDoorOff,
  IconEraser,
  IconEye,
  IconEyeOff,
  IconLine,
  IconLock,
  IconPencil,
  IconRotateClockwise,
  IconSparkles,
  IconSquare,
  IconSquareFilled,
  IconSun,
  IconTrash,
  type Icon,
} from "@tabler/icons-react";
import type { KeyboardEvent, ReactNode } from "react";
import { useMediaQuery } from "@/hooks/browser";
import { isConfirmingEnter } from "@/utils/keys";
import { waxColors } from "@/utils/tabletop/stage/canvasTheme";
import type { ToolId, ToolSettings } from "@/types/editor";
import type { AreaTemplate, AudioLibraryItem, TriggerRules } from "@/types/tabletop";
import { TriggerFields } from "@/components/TriggerFields";
import { Button } from "@/components/Button";
import { Choice, PaperInput } from "@/components/PaperControls";
import {
  choiceOptions,
  colorName,
  ColorPick,
  OptionRow,
  PanelActions,
  PanelHint,
  SizeRow,
  textOf,
  ToolPanel,
  type ToolOption,
} from "@/components/ToolPanel";
import { TextButton } from "@/components/TextButton";
import { MAX_MAP_TEXT } from "@/utils/tabletop/model/schema";
import { StampOptions } from "./StampOptions";
import { familyOf, toolById } from "./ToolRail";
import { WAX_OPTIONS } from "./waxOptions";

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
  templateColor: waxColors[4].value,
  templateLabel: "",
  doorAction: "open",
  stampIcon: "x",
  stampColor: waxColors[1].value,
  templateKind: "area",
  trigger: {},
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
  clearTemplates: () => void;
}

interface ToolOptionsProps {
  tool: ToolId;
  settings: ToolSettings;
  onChange: (patch: Partial<ToolSettings>) => void;
  actions: SceneActions;
  drawing?: DrawingActions;
  door?: DoorActions;
  template?: TemplateActions;
  templateCount?: number;
  sounds?: readonly AudioLibraryItem[];
  onToolChange: (tool: ToolId) => void;
}

export interface DrawingActions {
  color: string;
  onColor: (color: string) => void;
  onRotate: (degrees: number) => void;
  onRemove: () => void;
}

export interface DoorActions {
  onRemove: () => void;
}

export interface TemplateActions {
  id: string;
  shape: AreaTemplate["shape"];
  label: string;
  color: string;
  meters: string;
  trigger: TriggerRules | null;
  onTrigger: (patch: Partial<TriggerRules>) => void;
  onLabel: (label: string) => void;
  onColor: (color: string) => void;
  onRotate: (degrees: number) => void;
  onRemove: () => void;
}

interface ToolBody {
  title?: string;
  icon?: Icon;
  summary: string[];
  quick?: ReactNode;
  content: ReactNode;
}

type Change = ToolOptionsProps["onChange"];

const FOG_MODES = [
  { value: "reveal", text: "Revelar", icon: IconEye },
  { value: "hide", text: "Cobrir", icon: IconEyeOff },
] as const satisfies readonly ToolOption<ToolSettings["fogMode"]>[];

const FOG_SHAPES = [
  { value: "brush", text: "Pincel", icon: IconBrush },
  { value: "rectangle", text: "Retângulo", icon: IconSquare },
  { value: "ellipse", text: "Elipse", icon: IconCircle },
] as const satisfies readonly ToolOption<ToolSettings["fogShape"]>[];

const DRAW_MODES = [
  { value: "all", text: "Todos", icon: IconEye },
  { value: "master", text: "Só o mestre", icon: IconLock },
  { value: "fade", text: "Some em 5 s", icon: IconSparkles },
] as const satisfies readonly ToolOption<ToolSettings["drawMode"]>[];

const DOOR_ACTIONS = [
  { value: "open", text: "Abrir e fechar", icon: IconDoor },
  { value: "lock", text: "Trancar e destrancar", icon: IconLock },
  { value: "secret", text: "Esconder e mostrar", icon: IconEyeOff },
] as const satisfies readonly ToolOption<ToolSettings["doorAction"]>[];

const ERASE_MODES = [
  { value: "piece", text: "Um pedaço", icon: IconEraser },
  { value: "stroke", text: "O traço inteiro", icon: IconLine },
] as const satisfies readonly ToolOption<ToolSettings["eraseMode"]>[];

const TEMPLATE_KINDS = [
  { value: "area", text: "Área de efeito", icon: IconCircleDashed },
  { value: "trigger", text: "Zona de gatilho", icon: IconBell },
] as const satisfies readonly ToolOption<ToolSettings["templateKind"]>[];

const SHAPES = [
  { value: "rectangle", text: "Retângulo", icon: IconSquare },
  { value: "ellipse", text: "Círculo", icon: IconCircle },
  { value: "arrow", text: "Seta", icon: IconArrowNarrowRight },
  { value: "line", text: "Linha", icon: IconLine },
] as const satisfies readonly ToolOption<ToolSettings["shapeKind"]>[];

const FILLS = [
  { value: "outline", text: "Só contorno", icon: IconSquare },
  { value: "fill", text: "Cheio", icon: IconSquareFilled },
] as const satisfies readonly ToolOption<"outline" | "fill">[];

const TEMPLATE_SHAPES = [
  { value: "circle", text: "Círculo", icon: IconCircle },
  { value: "cone", text: "Cone", icon: IconCone },
  { value: "line", text: "Linha", icon: IconLine },
  { value: "square", text: "Quadrado", icon: IconSquare },
] as const satisfies readonly ToolOption<ToolSettings["templateShape"]>[];

interface PickProps<T extends string> {
  label: string;
  options: readonly ToolOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

function Pick<T extends string>({ label, options, value, onChange }: PickProps<T>) {
  return (
    <OptionRow label={label}>
      <Choice
        label={label}
        value={value}
        options={choiceOptions(options)}
        onChange={onChange}
        wide
      />
    </OptionRow>
  );
}

interface ActionProps {
  icon: Icon;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}

function Danger({ icon: ActionIcon, disabled, onClick, children }: ActionProps) {
  return (
    <Button tone="danger" disabled={disabled} onClick={onClick}>
      <ActionIcon aria-hidden="true" />
      {children}
    </Button>
  );
}

function Action({ icon: ActionIcon, onClick, children }: ActionProps) {
  return (
    <Button onClick={onClick}>
      <ActionIcon aria-hidden="true" />
      {children}
    </Button>
  );
}

function QuickHint({ children }: { children: ReactNode }) {
  return (
    <span className="[font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted">{children}</span>
  );
}

function fogBody(settings: ToolSettings, onChange: Change, actions: SceneActions): ToolBody {
  const brush = settings.fogShape === "brush";
  return {
    summary: [
      textOf(FOG_MODES, settings.fogMode),
      textOf(FOG_SHAPES, settings.fogShape),
      ...(brush ? [String(settings.fogSize)] : []),
    ],
    quick: (
      <>
        <Choice
          label="O que fazer no mapa"
          value={settings.fogMode}
          options={choiceOptions(FOG_MODES)}
          onChange={(fogMode) => onChange({ fogMode })}
        />
        <TextButton onClick={() => actions.coverFog(settings.fogMode === "hide")}>Tudo</TextButton>
      </>
    ),
    content: (
      <>
        <Pick
          label="O que fazer no mapa"
          options={FOG_MODES}
          value={settings.fogMode}
          onChange={(fogMode) => onChange({ fogMode })}
        />
        <Pick
          label="Formato"
          options={FOG_SHAPES}
          value={settings.fogShape}
          onChange={(fogShape) => onChange({ fogShape })}
        />
        {brush && (
          <SizeRow
            label="Tamanho do pincel"
            value={settings.fogSize}
            min={20}
            max={400}
            onChange={(fogSize) => onChange({ fogSize })}
          />
        )}
        <PanelHint>
          {settings.fogMode === "hide"
            ? "Arraste no mapa para esconder essa parte dos jogadores."
            : "Arraste no mapa para mostrar essa parte aos jogadores."}
        </PanelHint>
        <PanelActions>
          <Action icon={IconCloudFog} onClick={() => actions.coverFog(true)}>
            Cobrir o mapa todo
          </Action>
          <Action icon={IconSun} onClick={() => actions.coverFog(false)}>
            Limpar névoa
          </Action>
        </PanelActions>
      </>
    ),
  };
}

function drawBody(settings: ToolSettings, onChange: Change, actions: SceneActions): ToolBody {
  return {
    summary: [
      colorName(settings.drawColor),
      String(settings.drawSize),
      textOf(DRAW_MODES, settings.drawMode),
    ],
    quick: (
      <>
        <Choice
          label="Cor"
          value={settings.drawColor}
          options={WAX_OPTIONS}
          onChange={(drawColor) => onChange({ drawColor })}
          swatches
        />
        <TextButton onClick={actions.clearDrawings}>Apagar tudo</TextButton>
      </>
    ),
    content: (
      <>
        <ColorPick
          label="Cor"
          value={settings.drawColor}
          onChange={(drawColor) => onChange({ drawColor })}
        />
        <SizeRow
          label="Espessura"
          value={settings.drawSize}
          min={2}
          max={30}
          onChange={(drawSize) => onChange({ drawSize })}
        />
        <Pick
          label="Quem vê o traço"
          options={DRAW_MODES}
          value={settings.drawMode}
          onChange={(drawMode) => onChange({ drawMode })}
        />
        <PanelHint>
          Arraste no mapa para desenhar, e segure Shift para fazer uma linha reta.
        </PanelHint>
      </>
    ),
  };
}

function eraseBody(settings: ToolSettings, onChange: Change, actions: SceneActions): ToolBody {
  return {
    summary: [textOf(ERASE_MODES, settings.eraseMode), String(settings.eraseSize)],
    quick: (
      <Choice
        label="O que a borracha apaga"
        value={settings.eraseMode}
        options={choiceOptions(ERASE_MODES)}
        onChange={(eraseMode) => onChange({ eraseMode })}
      />
    ),
    content: (
      <>
        <Pick
          label="O que a borracha apaga"
          options={ERASE_MODES}
          value={settings.eraseMode}
          onChange={(eraseMode) => onChange({ eraseMode })}
        />
        <SizeRow
          label="Tamanho da borracha"
          value={settings.eraseSize}
          min={4}
          max={80}
          onChange={(eraseSize) => onChange({ eraseSize })}
        />
        <PanelHint>Passe a borracha por cima do desenho.</PanelHint>
        <PanelActions>
          <Danger icon={IconTrash} onClick={actions.clearDrawings}>
            Apagar todos os desenhos
          </Danger>
        </PanelActions>
      </>
    ),
  };
}

function templateBody(
  settings: ToolSettings,
  onChange: Change,
  actions: SceneActions,
  sounds: readonly AudioLibraryItem[],
  templateCount: number,
  coarse: boolean,
): ToolBody {
  const trigger = settings.templateKind === "trigger";
  const nameLabel = trigger ? "Aviso da zona de gatilho" : "Nome da área";
  const tap = coarse ? "Toque" : "Clique";
  return {
    summary: [
      textOf(TEMPLATE_KINDS, settings.templateKind),
      textOf(TEMPLATE_SHAPES, settings.templateShape),
    ],
    quick: (
      <Choice
        label="Formato"
        value={settings.templateShape}
        options={choiceOptions(TEMPLATE_SHAPES)}
        onChange={(templateShape) => onChange({ templateShape })}
      />
    ),
    content: (
      <>
        <Pick
          label="O que criar"
          options={TEMPLATE_KINDS}
          value={settings.templateKind}
          onChange={(templateKind) => onChange({ templateKind })}
        />
        <Pick
          label="Formato"
          options={TEMPLATE_SHAPES}
          value={settings.templateShape}
          onChange={(templateShape) => onChange({ templateShape })}
        />
        {!trigger && (
          <ColorPick
            label="Cor"
            value={settings.templateColor}
            onChange={(templateColor) => onChange({ templateColor })}
          />
        )}
        <OptionRow label={nameLabel}>
          <PaperInput
            aria-label={nameLabel}
            placeholder={trigger ? "Alguém pisou na placa…" : "Explosão, Névoa ácida…"}
            maxLength={40}
            value={settings.templateLabel}
            onChange={(event) => onChange({ templateLabel: event.currentTarget.value })}
          />
        </OptionRow>
        {trigger && (
          <TriggerFields
            rules={settings.trigger}
            sounds={sounds}
            onChange={(patch) => onChange({ trigger: { ...settings.trigger, ...patch } })}
          />
        )}
        <PanelHint>
          {trigger
            ? `Só o mestre vê a zona de gatilho. Arraste para criar ou ${tap.toLowerCase()} na borda para selecionar e mover.`
            : `Arraste para criar ou ${tap.toLowerCase()} na borda para selecionar e mover.`}
        </PanelHint>
        <PanelActions>
          <Danger icon={IconTrash} disabled={templateCount === 0} onClick={actions.clearTemplates}>
            {templateCount > 0
              ? `Apagar todas as áreas (${templateCount})`
              : "Apagar todas as áreas"}
          </Danger>
        </PanelActions>
      </>
    ),
  };
}

function textBody(settings: ToolSettings, onChange: Change): ToolBody {
  return {
    summary: [settings.mapText || "Sem texto", String(settings.textSize)],
    content: (
      <>
        <OptionRow label="O que escrever" value={`${settings.mapText.length}/${MAX_MAP_TEXT}`}>
          <PaperInput
            aria-label="O que escrever"
            placeholder="Igreja, Rua das Flores…"
            maxLength={MAX_MAP_TEXT}
            value={settings.mapText}
            onChange={(event) => onChange({ mapText: event.currentTarget.value })}
          />
        </OptionRow>
        <SizeRow
          label="Tamanho da letra"
          value={settings.textSize}
          min={12}
          max={160}
          onChange={(textSize) => onChange({ textSize })}
        />
        <ColorPick
          label="Cor"
          value={settings.textColor}
          onChange={(textColor) => onChange({ textColor })}
        />
        <PanelHint>Toque no mapa onde o texto vai ficar.</PanelHint>
      </>
    ),
  };
}

function shapeBody(settings: ToolSettings, onChange: Change): ToolBody {
  const fillable = settings.shapeKind === "rectangle" || settings.shapeKind === "ellipse";
  const fill = settings.shapeFill ? "fill" : "outline";
  return {
    summary: [textOf(SHAPES, settings.shapeKind), colorName(settings.shapeColor)],
    quick: (
      <Choice
        label="Forma"
        value={settings.shapeKind}
        options={choiceOptions(SHAPES)}
        onChange={(shapeKind) => onChange({ shapeKind })}
      />
    ),
    content: (
      <>
        <Pick
          label="Forma"
          options={SHAPES}
          value={settings.shapeKind}
          onChange={(shapeKind) => onChange({ shapeKind })}
        />
        <ColorPick
          label="Cor"
          value={settings.shapeColor}
          onChange={(shapeColor) => onChange({ shapeColor })}
        />
        {fillable && (
          <Pick
            label="Preenchimento"
            options={FILLS}
            value={fill}
            onChange={(next) => onChange({ shapeFill: next === "fill" })}
          />
        )}
        <PanelHint>Arraste no mapa para desenhar a forma.</PanelHint>
      </>
    ),
  };
}

function doorBody(settings: ToolSettings, onChange: Change, actions: SceneActions): ToolBody {
  return {
    summary: [textOf(DOOR_ACTIONS, settings.doorAction)],
    quick: <QuickHint>Arraste para criar uma porta</QuickHint>,
    content: (
      <>
        <Pick
          label="Quando você toca numa porta"
          options={DOOR_ACTIONS}
          value={settings.doorAction}
          onChange={(doorAction) => onChange({ doorAction })}
        />
        <PanelHint>
          Arraste no mapa para criar uma porta; trancada ela não abre, e escondida os jogadores não
          a veem.
        </PanelHint>
        <PanelActions>
          <Danger icon={IconDoorOff} onClick={actions.clearDoors}>
            Apagar todas as portas
          </Danger>
        </PanelActions>
      </>
    ),
  };
}

function bodyFor(
  tool: ToolId,
  settings: ToolSettings,
  onChange: Change,
  actions: SceneActions,
  sounds: readonly AudioLibraryItem[],
  templateCount: number,
  coarse: boolean,
): ToolBody | null {
  switch (tool) {
    case "fog":
      return fogBody(settings, onChange, actions);
    case "draw":
      return drawBody(settings, onChange, actions);
    case "erase":
      return eraseBody(settings, onChange, actions);
    case "template":
      return templateBody(settings, onChange, actions, sounds, templateCount, coarse);
    case "text":
      return textBody(settings, onChange);
    case "shape":
      return shapeBody(settings, onChange);
    case "door":
      return doorBody(settings, onChange, actions);
    case "measure":
      return {
        summary: ["Arraste para medir"],
        quick: <QuickHint>Arraste entre dois pontos</QuickHint>,
        content: (
          <PanelHint>
            Arraste no mapa para medir, e segure Alt para não encaixar na grade.
          </PanelHint>
        ),
      };
    case "stamp":
      return {
        summary: [colorName(settings.stampColor)],
        content: <StampOptions settings={settings} onChange={onChange} />,
      };
    case "select":
    case "pan":
    case "token":
      return null;
  }
}

function drawingBody({ color, onColor, onRotate, onRemove }: DrawingActions): ToolBody {
  return {
    title: "Traço selecionado",
    icon: IconPencil,
    summary: [colorName(color)],
    content: (
      <>
        <ColorPick label="Cor do traço" value={color} onChange={onColor} />
        <PanelHint>Arraste o traço para movê-lo, ou aperte Q ou R para girá-lo.</PanelHint>
        <PanelActions>
          <Action icon={IconRotateClockwise} onClick={() => onRotate(45)}>
            Girar
          </Action>
          <Danger icon={IconTrash} onClick={onRemove}>
            Apagar o traço
          </Danger>
        </PanelActions>
      </>
    ),
  };
}

function selectedDoorBody({ onRemove }: DoorActions): ToolBody {
  return {
    title: "Porta selecionada",
    icon: IconDoor,
    summary: ["Arraste as pontas para mudar o tamanho"],
    content: (
      <>
        <PanelHint>
          Arraste uma ponta para mudar o tamanho da porta, ou aperte Delete para apagá-la.
        </PanelHint>
        <PanelActions>
          <Danger icon={IconTrash} onClick={onRemove}>
            Apagar a porta
          </Danger>
        </PanelActions>
      </>
    ),
  };
}

function TemplateNameField({
  value,
  ariaLabel,
  placeholder,
  onCommit,
}: {
  value: string;
  ariaLabel: string;
  placeholder: string;
  onCommit: (next: string) => void;
}) {
  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (isConfirmingEnter(event)) {
      event.currentTarget.blur();
    } else if (event.key === "Escape") {
      event.stopPropagation();
      event.currentTarget.value = value;
      event.currentTarget.blur();
    }
  };
  return (
    <PaperInput
      aria-label={ariaLabel}
      placeholder={placeholder}
      maxLength={40}
      defaultValue={value}
      onKeyDown={handleKey}
      onBlur={(event) => {
        const next = event.currentTarget.value.trim();
        if (next !== value) {
          onCommit(next);
        } else {
          event.currentTarget.value = value;
        }
      }}
    />
  );
}

function selectedTemplateBody(
  {
    id,
    shape,
    label,
    color,
    meters,
    trigger,
    onTrigger,
    onLabel,
    onColor,
    onRotate,
    onRemove,
  }: TemplateActions,
  sounds: readonly AudioLibraryItem[],
  coarse: boolean,
): ToolBody {
  const rotatable = shape === "cone" || shape === "line";
  const shapeText = textOf(TEMPLATE_SHAPES, shape);
  const nameLabel = trigger ? "Aviso da zona de gatilho" : "Nome da área";
  const hint = coarse
    ? rotatable
      ? "Arraste para mover ou puxe a ponta para ajustar o alcance e a direção."
      : "Arraste para mover ou puxe a ponta para mudar o tamanho."
    : rotatable
      ? "Arraste para mover, puxe a ponta para ajustar, aperte Q ou R para girar ou Delete para apagar."
      : "Arraste para mover, puxe a ponta para mudar o tamanho ou aperte Delete para apagar.";
  return {
    title: trigger ? "Zona de gatilho selecionada" : "Área selecionada",
    icon: trigger ? IconBell : IconCircleDashed,
    summary: [shapeText, meters, ...(label ? [label] : [])],
    content: (
      <>
        <OptionRow label={nameLabel} value={`${shapeText} · ${meters}`}>
          <TemplateNameField
            key={`${id}:${label}`}
            value={label}
            ariaLabel={nameLabel}
            placeholder={trigger ? "Alguém pisou na placa…" : "Explosão, Névoa ácida…"}
            onCommit={onLabel}
          />
        </OptionRow>
        {trigger ? (
          <TriggerFields rules={trigger} sounds={sounds} onChange={onTrigger} />
        ) : (
          <ColorPick label="Cor da área" value={color} onChange={onColor} />
        )}
        <PanelHint>{hint}</PanelHint>
        <PanelActions>
          {rotatable && (
            <Action icon={IconRotateClockwise} onClick={() => onRotate(45)}>
              Girar
            </Action>
          )}
          <Danger icon={IconTrash} onClick={onRemove}>
            {trigger ? "Apagar a zona" : "Apagar a área"}
          </Danger>
        </PanelActions>
      </>
    ),
  };
}

function selectionBody(
  coarse: boolean,
  sounds: readonly AudioLibraryItem[],
  drawing?: DrawingActions,
  door?: DoorActions,
  template?: TemplateActions,
): ToolBody | null {
  if (drawing) return drawingBody(drawing);
  if (door) return selectedDoorBody(door);
  if (template) return selectedTemplateBody(template, sounds, coarse);
  return null;
}

function FamilyPick({
  tool,
  onToolChange,
}: {
  tool: ToolId;
  onToolChange: (tool: ToolId) => void;
}) {
  const family = familyOf(tool);
  if (!family) return null;
  const options = family.tools.map((member) => {
    const { label, icon } = toolById(member);
    return { value: member, text: label, icon };
  });
  return <Pick label="Ferramenta" options={options} value={tool} onChange={onToolChange} />;
}

export function ToolOptions({
  tool,
  settings,
  onChange,
  actions,
  drawing,
  door,
  template,
  templateCount = 0,
  sounds = [],
  onToolChange,
}: ToolOptionsProps) {
  const coarse = useMediaQuery("(pointer: coarse)");
  const body =
    tool === "select"
      ? selectionBody(coarse, sounds, drawing, door, template)
      : bodyFor(tool, settings, onChange, actions, sounds, templateCount, coarse);
  if (!body) return null;
  const family = familyOf(tool);
  const shown = toolById(tool);
  const title = body.title ?? family?.label ?? shown.label;
  const summary = [family ? shown.label : null, ...body.summary].filter(Boolean).join(" · ");
  return (
    <ToolPanel
      key={`${tool}:${title}`}
      title={title}
      icon={body.icon ?? shown.icon}
      summary={summary}
      quick={body.quick}
    >
      <FamilyPick tool={tool} onToolChange={onToolChange} />
      {body.content}
    </ToolPanel>
  );
}
