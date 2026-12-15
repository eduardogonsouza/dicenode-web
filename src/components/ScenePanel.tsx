import { Tabs } from "@base-ui/react/tabs";
import {
  IconCloud,
  IconGrid4x4,
  IconMap,
  IconMoon,
  IconNotes,
  IconPhoto,
  IconPhotoOff,
  IconRestore,
  type Icon,
} from "@tabler/icons-react";
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Card } from "@/components/Card";
import { OptionsMenu, type MenuOption } from "@/components/OptionsMenu";
import { IMAGE_ACCEPT, readMapFile } from "@/utils/tabletop/editor/imageFiles";
import { patchScene, patchSceneSection } from "@/utils/tabletop/model/operations";
import { duplicateScene, moveScene } from "@/utils/tabletop/model/scenes";
import { darknessAt } from "@/utils/tabletop/model/worldHour";
import type { TabletopDocument, TabletopScene } from "@/types/tabletop";
import {
  Choice,
  ColorRow,
  inputClass,
  NumberInput,
  RangeRow,
  SwitchRow,
  TextInput,
} from "@/components/PaperControls";
import { OptionRow } from "@/components/ToolPanel";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import styles from "@/styles/tabletop.module.scss";
import { TextButton } from "@/components/TextButton";
import sheet from "@/styles/components.module.scss";

interface ScenePanelProps {
  document: TabletopDocument;
  scene: TabletopScene;
  edit: EditDocument;
  onDelete: () => void;
}

type SceneTab = "geral" | "mapa" | "grade" | "luz";

type Section = <K extends "background" | "grid" | "fog" | "lighting">(
  key: K,
  values: Partial<TabletopScene[K]>,
) => void;

interface TabProps {
  scene: TabletopScene;
  section: Section;
}

const TABS: readonly { value: SceneTab; label: string; icon: Icon }[] = [
  { value: "geral", label: "Geral", icon: IconNotes },
  { value: "mapa", label: "Mapa", icon: IconMap },
  { value: "grade", label: "Grade", icon: IconGrid4x4 },
  { value: "luz", label: "Névoa e luz", icon: IconMoon },
];

const FITS = [
  { value: "cover", label: "Cobrir" },
  { value: "contain", label: "Conter" },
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
        className={styles.sceneLightPreview}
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

function gridWho({ visible, playersVisible = visible }: TabletopScene["grid"]) {
  if (visible && playersVisible) return "você e TV";
  if (visible) return "só você";
  if (playersVisible) return "só a TV";
  return "escondida";
}

function summaries(scene: TabletopScene) {
  const map = scene.background.imageDataUrl
    ? `${scene.background.imageName ?? "Imagem"} · ${FITS.find((fit) => fit.value === scene.background.fit)?.label}`
    : "Sem mapa";
  const grid = `${GRID_KINDS.find((kind) => kind.value === scene.grid.kind)?.label} · ${scene.grid.size} px · ${gridWho(scene.grid)}`;
  const light = lightOf(scene)?.label ?? `${percent(scene.lighting.darkness)} de escuridão`;
  const fog = scene.fog.baseHidden ? "Começa coberta" : "Começa aberta";
  return { map, grid, light, fog };
}

function SceneNotes({ notes, onCommit }: { notes: string; onCommit: (notes: string) => void }) {
  const [draft, setDraft] = useState(notes);
  return (
    <textarea
      className={inputClass}
      aria-label="Notas do mestre nesta cena"
      placeholder="Notas só para você: o NPC mente sobre a chave…"
      rows={3}
      maxLength={4_000}
      value={draft}
      onChange={(event) => setDraft(event.currentTarget.value)}
      onBlur={() => draft !== notes && onCommit(draft)}
    />
  );
}

interface QuickProps {
  icon: Icon;
  title: string;
  value: string;
  onOpen: () => void;
}

function Quick({ icon: QuickIcon, title, value, onOpen }: QuickProps) {
  return (
    <button type="button" className={styles.sceneQuick} onClick={onOpen}>
      <QuickIcon aria-hidden="true" />
      <b>{title}</b>
      <span>{value}</span>
    </button>
  );
}

interface GeneralTabProps extends TabProps {
  edit: EditDocument;
  onOpen: (tab: SceneTab) => void;
}

function GeneralTab({ scene, edit, onOpen }: GeneralTabProps) {
  const sum = summaries(scene);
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
      <div className={styles.sceneQuickGrid}>
        <Quick icon={IconMap} title="Mapa" value={sum.map} onOpen={() => onOpen("mapa")} />
        <Quick icon={IconGrid4x4} title="Grade" value={sum.grid} onOpen={() => onOpen("grade")} />
        <Quick icon={IconMoon} title="Luz" value={sum.light} onOpen={() => onOpen("luz")} />
        <Quick icon={IconCloud} title="Névoa" value={sum.fog} onOpen={() => onOpen("luz")} />
      </div>
    </>
  );
}

function MapTab({ scene, section }: TabProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const hasMap = Boolean(scene.background.imageDataUrl);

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
      {scene.background.imageDataUrl && (
        <img className={styles.panelThumb} src={scene.background.imageDataUrl} alt="" />
      )}
      <div className={styles.panelActions}>
        <TextButton onClick={() => fileRef.current?.click()} disabled={loading}>
          <IconPhoto aria-hidden="true" />
          {loading ? "Abrindo a imagem…" : hasMap ? "Trocar o mapa" : "Escolher imagem"}
        </TextButton>
        {hasMap && (
          <TextButton
            onClick={() => section("background", { imageDataUrl: null, imageName: null })}
          >
            <IconPhotoOff aria-hidden="true" />
            Tirar o mapa
          </TextButton>
        )}
      </div>
      {mapError && (
        <p className={sheet.sheetError} role="alert">
          {mapError}
        </p>
      )}
      <input
        ref={fileRef}
        type="file"
        accept={IMAGE_ACCEPT}
        className={styles.panelFile}
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          void chooseMap(event.currentTarget.files?.[0]);
          event.currentTarget.value = "";
        }}
      />
      {hasMap && (
        <OptionRow label="Como o mapa ocupa a cena">
          <Choice
            label="Encaixe do mapa"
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
      <SwitchRow
        label="Mostrar a grade na TV"
        checked={scene.grid.playersVisible ?? scene.grid.visible}
        onChange={(playersVisible) => section("grid", { playersVisible })}
      />
      <NumberInput
        label={square ? "Quadro em pixels" : "Hexágono em pixels"}
        value={scene.grid.size}
        min={8}
        max={400}
        onCommit={(size) => section("grid", { size: Math.max(8, Math.min(400, size)) })}
      />
      <NumberInput
        label={square ? "Metros por quadro" : "Metros por hexágono"}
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
        label="Força da grade"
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
      <h3 className={styles.panelSectionTitle}>Névoa</h3>
      <SwitchRow
        label="Cena começa coberta"
        checked={scene.fog.baseHidden}
        onChange={(baseHidden) => section("fog", { baseHidden })}
      />
      <SwitchRow
        label="Lembrar o que foi revelado"
        checked={scene.fog.exploration}
        onChange={(exploration) => section("fog", { exploration })}
      />
      {scene.fog.explored.length > 0 && (
        <TextButton onClick={() => section("fog", { explored: [] })}>
          <IconRestore aria-hidden="true" />
          Esquecer o explorado
        </TextButton>
      )}
      <h3 className={styles.panelSectionTitle}>Luz</h3>
      <OptionRow label="Luz da cena" value={lightOf(scene)?.label ?? "Personalizada"}>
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
        label="A escuridão segue a hora"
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
            label: "Mover para antes",
            onSelect: () => edit((current) => moveScene(current, scene.id, -1)),
          },
        ]
      : []),
    ...(index < last
      ? [
          {
            label: "Mover para depois",
            onSelect: () => edit((current) => moveScene(current, scene.id, 1)),
          },
        ]
      : []),
    ...(last > 0 ? [{ label: "Apagar cena", onSelect: onDelete, danger: true }] : []),
  ];
}

export function ScenePanel({ document, scene, edit, onDelete }: ScenePanelProps) {
  const [tab, setTab] = useState<SceneTab>("geral");
  const index = document.scenes.findIndex((entry) => entry.id === scene.id);
  const section: Section = (key, values) =>
    edit((current) => patchSceneSection(current, scene.id, key, values));

  const panels: Record<SceneTab, ReactNode> = {
    geral: <GeneralTab scene={scene} section={section} edit={edit} onOpen={setTab} />,
    mapa: <MapTab scene={scene} section={section} />,
    grade: <GridTab scene={scene} section={section} />,
    luz: <LightTab scene={scene} section={section} worldHour={document.worldHour} />,
  };

  return (
    <Card
      label="Cena"
      title={scene.name}
      meta={
        <span className={styles.sceneMeta}>
          {index + 1} de {document.scenes.length}
          <OptionsMenu
            label={`Ações de ${scene.name}`}
            triggerClassName={styles.sceneMenuTrigger}
            options={sceneMenu(document, scene, edit, onDelete)}
          />
        </span>
      }
    >
      <Tabs.Root value={tab} onValueChange={(value) => setTab(value as SceneTab)}>
        <Tabs.List className={styles.scenePanelTabs} aria-label="Partes da cena">
          {TABS.map(({ value, label, icon: TabIcon }) => (
            <Tabs.Tab key={value} value={value} className={styles.scenePanelTab}>
              <TabIcon aria-hidden="true" />
              {label}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <Tabs.Panel value={tab} className={styles.scenePanelBody}>
          {panels[tab]}
        </Tabs.Panel>
      </Tabs.Root>
    </Card>
  );
}
