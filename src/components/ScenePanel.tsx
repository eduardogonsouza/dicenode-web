import {
  IconArrowLeft,
  IconArrowRight,
  IconCopy,
  IconPhoto,
  IconPhotoOff,
  IconRestore,
  IconTrash,
} from "@tabler/icons-react";
import { useRef, useState } from "react";
import { PaperCard } from "@/components/PaperCard";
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

const percent = (value: number) => `${Math.round(value * 100)}%`;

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

export function ScenePanel({ document, scene, edit, onDelete }: ScenePanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const index = document.scenes.findIndex((entry) => entry.id === scene.id);
  const section = <K extends "background" | "grid" | "fog" | "lighting">(
    key: K,
    values: Partial<TabletopScene[K]>,
  ) => edit((current) => patchSceneSection(current, scene.id, key, values));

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
    <PaperCard label="Cena" title={scene.name} meta={`${index + 1} de ${document.scenes.length}`}>
      <div className={styles.panelBody}>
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
        <div className={styles.panelActions}>
          <TextButton onClick={() => edit((current) => duplicateScene(current, scene.id))}>
            <IconCopy aria-hidden="true" />
            Duplicar
          </TextButton>
          <TextButton
            disabled={index === 0}
            onClick={() => edit((current) => moveScene(current, scene.id, -1))}
          >
            <IconArrowLeft aria-hidden="true" />
            Mover para trás
          </TextButton>
          <TextButton
            disabled={index === document.scenes.length - 1}
            onClick={() => edit((current) => moveScene(current, scene.id, 1))}
          >
            <IconArrowRight aria-hidden="true" />
            Mover para frente
          </TextButton>
          <TextButton disabled={document.scenes.length === 1} onClick={onDelete}>
            <IconTrash aria-hidden="true" />
            Apagar cena
          </TextButton>
        </div>

        <section className={styles.panelSection} aria-label="Mapa">
          <h3 className={styles.panelSectionTitle}>Mapa</h3>
          {scene.background.imageDataUrl && (
            <img className={styles.panelThumb} src={scene.background.imageDataUrl} alt="" />
          )}
          <div className={styles.panelActions}>
            <TextButton onClick={() => fileRef.current?.click()} disabled={loading}>
              <IconPhoto aria-hidden="true" />
              {loading
                ? "Abrindo a imagem…"
                : scene.background.imageDataUrl
                  ? "Trocar o mapa"
                  : "Escolher imagem"}
            </TextButton>
            {scene.background.imageDataUrl && (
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
          {scene.background.imageDataUrl && (
            <Choice
              label="Encaixe do mapa"
              value={scene.background.fit}
              options={FITS}
              onChange={(fit) => section("background", { fit })}
            />
          )}
          <ColorRow
            label="Cor do fundo"
            value={scene.background.color}
            onCommit={(color) => section("background", { color })}
          />
        </section>

        <section className={styles.panelSection} aria-label="Grade">
          <h3 className={styles.panelSectionTitle}>Grade</h3>
          <Choice
            label="Forma da grade"
            value={scene.grid.kind}
            options={GRID_KINDS}
            onChange={(kind) => section("grid", { kind })}
          />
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
            label={scene.grid.kind === "square" ? "Quadro em pixels" : "Hexágono em pixels"}
            value={scene.grid.size}
            min={8}
            max={400}
            onCommit={(size) => section("grid", { size: Math.max(8, Math.min(400, size)) })}
          />
          <NumberInput
            label={scene.grid.kind === "square" ? "Metros por quadro" : "Metros por hexágono"}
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
        </section>

        <section className={styles.panelSection} aria-label="Névoa">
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
        </section>

        <section className={styles.panelSection} aria-label="Luz">
          <h3 className={styles.panelSectionTitle}>Luz</h3>
          <SwitchRow
            label="A escuridão segue a hora"
            checked={scene.lighting.followsHour}
            onChange={(followsHour) =>
              section("lighting", {
                followsHour,
                ...(followsHour && { darkness: darknessAt(document.worldHour) }),
              })
            }
          />
          <Choice<Light | "">
            label="Luz da cena"
            value={LIGHTS.find((light) => light.darkness === scene.lighting.darkness)?.value ?? ""}
            options={LIGHTS}
            onChange={(picked) => {
              const light = LIGHTS.find((entry) => entry.value === picked);
              if (light) {
                section("lighting", { darkness: light.darkness });
              }
            }}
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
        </section>
      </div>
    </PaperCard>
  );
}
