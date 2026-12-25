import { Tabs } from "@base-ui/react/tabs";
import {
  IconGrid4x4,
  IconMap,
  IconMoon,
  IconPhoto,
  IconPhotoOff,
  type Icon,
} from "@tabler/icons-react";
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Card } from "@/components/Card";
import { OptionsMenu, type MenuOption } from "@/components/OptionsMenu";
import { IMAGE_ACCEPT, readMapFile } from "@/utils/tabletop/editor/imageFiles";
import { MAX_SCENE_NOTES } from "@/utils/tabletop/model/limits";
import { patchScene, patchSceneSection } from "@/utils/tabletop/model/operations";
import { duplicateScene, moveScene } from "@/utils/tabletop/model/scenes";
import { darknessAt } from "@/utils/tabletop/model/worldHour";
import type { TabletopDocument, TabletopScene } from "@/types/tabletop";
import {
  Choice,
  ColorRow,
  NumberInput,
  RangeRow,
  SwitchRow,
  TextInput,
  PaperTextarea,
} from "@/components/PaperControls";
import { OptionRow } from "@/components/ToolPanel";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import { TextButton } from "@/components/TextButton";
import { Button } from "@/components/Button";
import { PanelError } from "@/components/PanelText";

interface ScenePanelProps {
  document: TabletopDocument;
  scene: TabletopScene;
  edit: EditDocument;
  onCoverFog: (hidden: boolean) => void;
  onDelete: () => void;
}

type SceneTab = "mapa" | "grade" | "luz";

type Section = <K extends "background" | "grid" | "fog" | "lighting">(
  key: K,
  values: Partial<TabletopScene[K]>,
) => void;

interface TabProps {
  scene: TabletopScene;
  section: Section;
}

const TABS: readonly { value: SceneTab; label: string; icon: Icon }[] = [
  { value: "mapa", label: "Mapa", icon: IconMap },
  { value: "grade", label: "Grade", icon: IconGrid4x4 },
  { value: "luz", label: "Luz", icon: IconMoon },
];

const FITS = [
  { value: "cover", label: "Preencher" },
  { value: "contain", label: "Inteiro" },
  { value: "stretch", label: "Esticar" },
] as const;

const GRID_KINDS = [
  { value: "square", label: "Quadrados" },
  { value: "hex-pointy", label: "Hexágonos em pé" },
  { value: "hex-flat", label: "Hexágonos deitados" },
] as const;

const LIGHTS = [
  { value: "dia", label: "Dia", darkness: 0 },
  { value: "crepusculo", label: "Crepúsculo", darkness: 0.35 },
  { value: "noite", label: "Noite", darkness: 0.7 },
  { value: "breu", label: "Breu", darkness: 0.95 },
] as const;

type Light = (typeof LIGHTS)[number]["value"];

const LIGHT_OPTIONS = LIGHTS.map(({ value, label, darkness }) => ({
  value,
  name: label,
  label: (
    <>
      <i
        className="block w-full h-[34px] rounded-sm shadow-[inset_0_0_0_1px_var(--line)] [background:linear-gradient(rgb(0_0_0/var(--darkness))_0_0),var(--color-carbon)]"
        style={{ "--darkness": darkness } as CSSProperties}
        aria-hidden="true"
      />
      <span>{label}</span>
    </>
  ),
}));

const percent = (value: number) => `${Math.round(value * 100)}%`;

function lightOf(scene: TabletopScene) {
  return LIGHTS.find((light) => light.darkness === scene.lighting.darkness);
}

function SceneNotes({ notes, onCommit }: { notes: string; onCommit: (notes: string) => void }) {
  const [draft, setDraft] = useState(notes);
  return (
    <>
      <PaperTextarea
        aria-label="Notas do mestre nesta cena"
        placeholder="Notas só para você: o NPC mente sobre a chave…"
        rows={3}
        maxLength={MAX_SCENE_NOTES}
        value={draft}
        onChange={(event) => setDraft(event.currentTarget.value)}
        onBlur={() => draft !== notes && onCommit(draft)}
      />
      {draft.length >= MAX_SCENE_NOTES && (
        <PanelError role="status">
          A nota chegou ao limite de {MAX_SCENE_NOTES.toLocaleString("pt-BR")} letras. O que passar
          disso não entra.
        </PanelError>
      )}
    </>
  );
}

function MapPicture({ scene, section }: TabProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const map = scene.background.imageDataUrl;

  const chooseMap = async (file: File | undefined) => {
    if (!file) {
      return;
    }
    setLoading(true);
    try {
      const map = await readMapFile(file);
      setMapError(null);
      section("background", { imageDataUrl: map.imageDataUrl, imageName: map.name });
    } catch (error) {
      setMapError(error instanceof Error ? error.message : "Não deu para usar essa imagem.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className="relative block w-full aspect-video p-0 overflow-hidden text-text bg-bg border border-line-strong rounded-md cursor-pointer hover:border-muted disabled:cursor-wait focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2"
        onClick={() => fileRef.current?.click()}
        disabled={loading}
      >
        {map && <img className="size-full object-cover" src={map} alt="" />}
        <span className="absolute left-2 bottom-2 flex items-center gap-2 py-1.5 px-2.5 [font:600_var(--text-sm)/1.35_var(--font-sans)] bg-raised border border-line-strong rounded-sm [&_svg]:size-[18px]">
          <IconPhoto aria-hidden="true" stroke={1.8} />
          {loading ? "Abrindo a imagem…" : map ? "Trocar o mapa" : "Escolher imagem do mapa"}
        </span>
      </button>
      {mapError && <PanelError role="alert">{mapError}</PanelError>}
      <input
        ref={fileRef}
        type="file"
        accept={IMAGE_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          void chooseMap(event.currentTarget.files?.[0]);
          event.currentTarget.value = "";
        }}
      />
    </>
  );
}

function MapTab({ scene, section, edit }: TabProps & { edit: EditDocument }) {
  const hasMap = Boolean(scene.background.imageDataUrl);
  return (
    <>
      <TextInput
        label="Nome"
        value={scene.name}
        onCommit={(name) => edit((current) => patchScene(current, scene.id, () => ({ name })))}
      />
      <SceneNotes
        key={`${scene.id}:${scene.notes}`}
        notes={scene.notes}
        onCommit={(notes) => edit((current) => patchScene(current, scene.id, () => ({ notes })))}
      />
      {hasMap && (
        <OptionRow label="Como o mapa ocupa a cena">
          <Choice
            label="Como o mapa ocupa a cena"
            value={scene.background.fit}
            options={FITS}
            onChange={(fit) => section("background", { fit })}
            wide
          />
        </OptionRow>
      )}
      <ColorRow
        label="Cor do fundo"
        value={scene.background.color}
        onCommit={(color) => section("background", { color })}
      />
      {hasMap && (
        <TextButton onClick={() => section("background", { imageDataUrl: null, imageName: null })}>
          <IconPhotoOff aria-hidden="true" />
          Tirar o mapa
        </TextButton>
      )}
    </>
  );
}

function GridTab({ scene, section }: TabProps) {
  const square = scene.grid.kind === "square";
  return (
    <>
      <OptionRow label="Forma da grade">
        <Choice
          label="Forma da grade"
          value={scene.grid.kind}
          options={GRID_KINDS}
          onChange={(kind) => section("grid", { kind })}
          wide
        />
      </OptionRow>
      <SwitchRow
        label="Mostrar a grade para mim"
        checked={scene.grid.visible}
        onChange={(visible) => section("grid", { visible })}
      />
      <NumberInput
        label={square ? "Tamanho do quadrado (pixels)" : "Tamanho do hexágono (pixels)"}
        value={scene.grid.size}
        min={8}
        max={400}
        onCommit={(size) => section("grid", { size: Math.max(8, Math.min(400, size)) })}
      />
      <NumberInput
        label={square ? "Metros que um quadrado vale" : "Metros que um hexágono vale"}
        value={scene.grid.metersPerCell}
        min={0.1}
        step={0.5}
        onCommit={(metersPerCell) => section("grid", { metersPerCell })}
      />
      <ColorRow
        label="Cor da grade"
        value={scene.grid.color}
        onCommit={(color) => section("grid", { color })}
      />
      <RangeRow
        label="Quanto a grade aparece"
        value={scene.grid.opacity}
        min={0}
        max={1}
        step={0.05}
        format={percent}
        onCommit={(opacity) => section("grid", { opacity })}
      />
    </>
  );
}

function LightTab({ scene, section, worldHour }: TabProps & { worldHour: number }) {
  return (
    <>
      <OptionRow label="Luz da cena">
        <Choice<Light | "">
          label="Luz da cena"
          value={lightOf(scene)?.value ?? ""}
          options={LIGHT_OPTIONS}
          onChange={(picked) => {
            const light = LIGHTS.find((entry) => entry.value === picked);
            if (light) {
              section("lighting", { darkness: light.darkness });
            }
          }}
          tiles
        />
      </OptionRow>
      <SwitchRow
        label="Escurecer conforme a hora da história"
        checked={scene.lighting.followsHour}
        onChange={(followsHour) =>
          section("lighting", {
            followsHour,
            ...(followsHour && { darkness: darknessAt(worldHour) }),
          })
        }
      />
      <RangeRow
        label="Escuridão"
        value={scene.lighting.darkness}
        min={0}
        max={1}
        step={0.05}
        format={percent}
        onCommit={(darkness) => section("lighting", { darkness })}
      />
      {scene.lighting.darkness > 0 && (
        <ColorRow
          label="Cor da escuridão"
          value={scene.lighting.color}
          onCommit={(color) => section("lighting", { color })}
        />
      )}
    </>
  );
}

function sceneMenu(
  document: TabletopDocument,
  scene: TabletopScene,
  edit: EditDocument,
  onDelete: () => void,
): MenuOption[] {
  const index = document.scenes.findIndex((entry) => entry.id === scene.id);
  const last = document.scenes.length - 1;
  return [
    {
      label: "Duplicar cena",
      onSelect: () => edit((current) => duplicateScene(current, scene.id)),
    },
    ...(index > 0
      ? [
          {
            label: "Mover para a esquerda",
            onSelect: () => edit((current) => moveScene(current, scene.id, -1)),
          },
        ]
      : []),
    ...(index < last
      ? [
          {
            label: "Mover para a direita",
            onSelect: () => edit((current) => moveScene(current, scene.id, 1)),
          },
        ]
      : []),
    ...(last > 0 ? [{ label: "Apagar cena", onSelect: onDelete, danger: true }] : []),
  ];
}

export function ScenePanel({ document, scene, edit, onCoverFog, onDelete }: ScenePanelProps) {
  const [tab, setTab] = useState<SceneTab>("mapa");
  const index = document.scenes.findIndex((entry) => entry.id === scene.id);
  const section: Section = (key, values) =>
    edit((current) => patchSceneSection(current, scene.id, key, values));

  const panels: Record<SceneTab, ReactNode> = {
    mapa: <MapTab scene={scene} section={section} edit={edit} />,
    grade: <GridTab scene={scene} section={section} />,
    luz: <LightTab scene={scene} section={section} worldHour={document.worldHour} />,
  };

  return (
    <Card
      label="Cena"
      title={scene.name}
      meta={
        <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap">
          {index + 1} de {document.scenes.length}
          <OptionsMenu
            label={`Ações de ${scene.name}`}
            triggerClassName="grid place-items-center size-9 p-0 text-text bg-transparent border-none rounded-sm cursor-pointer [&_svg]:size-5 hover:bg-hover focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-1"
            options={sceneMenu(document, scene, edit, onDelete)}
          />
        </span>
      }
    >
      <MapPicture scene={scene} section={section} />
      <SwitchRow
        label="Começar a cena toda escondida"
        checked={scene.fog.baseHidden}
        onChange={(baseHidden) => section("fog", { baseHidden })}
      />
      <SwitchRow
        label="Mostrar a grade para os jogadores"
        checked={scene.grid.playersVisible ?? scene.grid.visible}
        onChange={(playersVisible) => section("grid", { playersVisible })}
      />
      <div className="grid grid-cols-2 gap-2">
        <Button className="px-2" onClick={() => onCoverFog(false)}>
          Revelar tudo
        </Button>
        <Button className="px-2" onClick={() => onCoverFog(true)}>
          Cobrir tudo
        </Button>
      </div>
      <Tabs.Root
        className="pt-1.5 border-t border-line"
        value={tab}
        onValueChange={(value) => setTab(value as SceneTab)}
      >
        <Tabs.List
          className="grid grid-cols-3 gap-0.5 mt-0 mx-0 mb-3 border-b border-line"
          aria-label="Partes da cena"
        >
          {TABS.map(({ value, label, icon: TabIcon }) => (
            <Tabs.Tab
              key={value}
              value={value}
              className="grid justify-items-center gap-1 min-w-0 min-h-[52px] px-0.5 py-1.5 [font:600_var(--text-xs)/1.1_var(--font-sans)] text-center text-muted bg-transparent border-b-2 border-b-transparent cursor-pointer [&_svg]:size-[18px] hover:not-aria-selected:text-text hover:not-aria-selected:bg-hover aria-selected:text-text aria-selected:border-b-brand aria-selected:[&_svg]:text-brand-ink focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:-outline-offset-2"
            >
              <TabIcon aria-hidden="true" />
              {label}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <Tabs.Panel value={tab} className="grid gap-3">
          {panels[tab]}
        </Tabs.Panel>
      </Tabs.Root>
    </Card>
  );
}
