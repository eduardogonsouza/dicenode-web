import { useRef, useState } from "react";
import { PaperCard } from "@/components/PaperCard";
import { IMAGE_ACCEPT, MAP_SIZE, readImageFile } from "@/features/tabletop/editor/imageFiles";
import { patchScene, patchSceneSection } from "@/features/tabletop/model/operations";
import { deleteScene, duplicateScene, moveScene } from "@/features/tabletop/model/scenes";
import type { TabletopDocument, TabletopScene } from "@/types/tabletop";
import {
  ActionLink,
  Choice,
  ColorRow,
  NumberInput,
  RangeRow,
  SwitchRow,
  TextInput,
} from "@/components/PaperControls";
import type { EditDocument } from "./types";
import styles from "./Panel.module.css";

interface ScenePanelProps {
  document: TabletopDocument;
  scene: TabletopScene;
  edit: EditDocument;
}

const FITS = [
  { value: "cover", label: "Cobrir" },
  { value: "contain", label: "Conter" },
  { value: "stretch", label: "Esticar" },
] as const;

const percent = (value: number) => `${Math.round(value * 100)}%`;

export function ScenePanel({ document, scene, edit }: ScenePanelProps) {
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
      const map = await readImageFile(file, MAP_SIZE);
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
      <div className={styles.body}>
        <TextInput
          label="Nome"
          value={scene.name}
          onCommit={(name) => edit((current) => patchScene(current, scene.id, () => ({ name })))}
        />
        <div className={styles.actions}>
          <ActionLink onClick={() => edit((current) => duplicateScene(current, scene.id))}>
            Duplicar
          </ActionLink>
          <ActionLink
            disabled={index === 0}
            onClick={() => edit((current) => moveScene(current, scene.id, -1))}
          >
            Mover para trás
          </ActionLink>
          <ActionLink
            disabled={index === document.scenes.length - 1}
            onClick={() => edit((current) => moveScene(current, scene.id, 1))}
          >
            Mover para frente
          </ActionLink>
          <ActionLink
            disabled={document.scenes.length === 1}
            onClick={() => edit((current) => deleteScene(current, scene.id))}
          >
            Apagar cena
          </ActionLink>
        </div>

        <section className={styles.section} aria-label="Mapa">
          <h3 className={styles.sectionTitle}>Mapa</h3>
          {scene.background.imageDataUrl && (
            <img className={styles.thumb} src={scene.background.imageDataUrl} alt="" />
          )}
          <div className={styles.actions}>
            <ActionLink onClick={() => fileRef.current?.click()} disabled={loading}>
              {loading
                ? "Abrindo a imagem…"
                : scene.background.imageDataUrl
                  ? "Trocar o mapa"
                  : "Escolher imagem"}
            </ActionLink>
            {scene.background.imageDataUrl && (
              <ActionLink
                onClick={() => section("background", { imageDataUrl: null, imageName: null })}
              >
                Tirar o mapa
              </ActionLink>
            )}
          </div>
          {mapError && (
            <p className={styles.error} role="alert">
              {mapError}
            </p>
          )}
          <input
            ref={fileRef}
            type="file"
            accept={IMAGE_ACCEPT}
            className={styles.file}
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

        <section className={styles.section} aria-label="Grade">
          <h3 className={styles.sectionTitle}>Grade</h3>
          <SwitchRow
            label="Mostrar a grade"
            checked={scene.grid.visible}
            onChange={(visible) => section("grid", { visible })}
          />
          <NumberInput
            label="Quadro em pixels"
            value={scene.grid.size}
            min={8}
            max={400}
            onCommit={(size) => section("grid", { size: Math.max(8, Math.min(400, size)) })}
          />
          <NumberInput
            label="Metros por quadro"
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

        <section className={styles.section} aria-label="Névoa">
          <h3 className={styles.sectionTitle}>Névoa</h3>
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
            <ActionLink onClick={() => section("fog", { explored: [] })}>
              Esquecer o explorado
            </ActionLink>
          )}
        </section>

        <section className={styles.section} aria-label="Luz">
          <h3 className={styles.sectionTitle}>Luz</h3>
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
