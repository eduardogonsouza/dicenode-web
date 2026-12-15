import { IconMusicOff, IconPlayerPlay, IconTrash, IconUpload } from "@tabler/icons-react";
import { useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import { Card } from "@/components/Card";
import {
  playEffect,
  setMasterVolume,
  setMuted,
  useAudioPreferences,
} from "@/utils/tabletop/editor/audio";
import { storeAudio } from "@/utils/tabletop/editor/persistence";
import { addAudioItem, removeAudioItem } from "@/utils/tabletop/model/library";
import { patchSceneSection } from "@/utils/tabletop/model/operations";
import type { AudioLibraryItem, TabletopScene } from "@/types/tabletop";
import { Choice, RangeRow, SwitchRow, inputClass } from "@/components/PaperControls";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import styles from "@/styles/tabletop.module.scss";
import { IconButton } from "@/components/IconButton";
import { TextButton } from "@/components/TextButton";
import sheet from "@/styles/components.module.scss";

const audioUrl = z.url({ protocol: /^https?$/ });

interface AudioPanelProps {
  scene: TabletopScene;
  liveScene: TabletopScene;
  library: AudioLibraryItem[];
  edit: EditDocument;
}

type AudioKind = AudioLibraryItem["kind"];

const KINDS = [
  { value: "music", label: "Trilha" },
  { value: "sfx", label: "Efeito" },
] as const;

const MAX_AUDIO_BYTES = 30 * 1024 * 1024;
const percent = (value: number) => `${Math.round(value * 100)}%`;

function nameFromUrl(url: string) {
  try {
    const last = new URL(url).pathname.split("/").filter(Boolean).at(-1);
    return decodeURIComponent(last ?? "").replace(/\.[^.]+$/, "") || "Áudio";
  } catch {
    return "Áudio";
  }
}

export function AudioPanel({ scene, liveScene, library, edit }: AudioPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<AudioKind>("music");
  const [error, setError] = useState<string | null>(null);
  const preferences = useAudioPreferences();
  const tracks = library.filter((item) => item.kind === kind);
  const current = library.find((item) => item.id === scene.audio.trackId);

  const addUrl = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("url");
    const url = field instanceof HTMLInputElement ? field.value.trim() : "";
    if (!audioUrl.safeParse(url).success) {
      setError("Cole um endereço que comece com http:// ou https://.");
      return;
    }
    setError(null);
    if (field instanceof HTMLInputElement) {
      field.value = "";
    }
    edit((document) => addAudioItem(document, { name: nameFromUrl(url), kind, url }));
  };

  const importFile = async (file: File | undefined) => {
    if (!file) {
      return;
    }
    if (!file.type.startsWith("audio/") || file.size > MAX_AUDIO_BYTES) {
      setError("Use um arquivo de áudio de até 30 MB.");
      return;
    }
    try {
      const blobId = await storeAudio(file);
      setError(null);
      const name = file.name.replace(/\.[^.]+$/, "").slice(0, 60) || "Áudio";
      edit((document) => addAudioItem(document, { name, kind, blobId }));
    } catch {
      setError("Este navegador não deixou guardar o arquivo.");
    }
  };

  const setTrack = (trackId: string | null) =>
    edit((document) => patchSceneSection(document, scene.id, "audio", { trackId }));

  return (
    <Card label="Áudio">
      <div className={styles.panelBody}>
        <p className={sheet.sheetMuted}>
          {current ? `Trilha desta cena: ${current.name}.` : "Esta cena está sem trilha."}
          {liveScene.id !== scene.id && " Toca a trilha da cena que está no ar."}
        </p>
        {current && (
          <>
            <RangeRow
              label="Volume da trilha"
              value={scene.audio.volume}
              min={0}
              max={1}
              step={0.05}
              format={percent}
              onCommit={(volume) =>
                edit((document) => patchSceneSection(document, scene.id, "audio", { volume }))
              }
            />
            <TextButton onClick={() => setTrack(null)}>
              <IconMusicOff aria-hidden="true" />
              Tirar a trilha
            </TextButton>
          </>
        )}

        <section className={styles.panelSection} aria-label="Sons">
          <h3 className={styles.panelSectionTitle}>Sons</h3>
          <Choice
            label="Tipo de som"
            value={kind}
            options={KINDS}
            onChange={(next) => {
              setError(null);
              setKind(next);
            }}
          />
          {tracks.length === 0 ? (
            <p className={sheet.sheetMuted}>
              {kind === "music"
                ? "Nenhuma trilha ainda. Cole um link ou importe um arquivo."
                : "Nenhum efeito ainda. Portas rangendo, trovões, gritos."}
            </p>
          ) : (
            <ul className={styles.panelCombatants}>
              {tracks.map((item) => (
                <li
                  key={item.id}
                  className={styles.panelTrack}
                  data-current={item.id === scene.audio.trackId || undefined}
                >
                  <IconButton
                    label={
                      item.kind === "music" ? `Usar ${item.name} nesta cena` : `Tocar ${item.name}`
                    }
                    onClick={() =>
                      item.kind === "music" ? setTrack(item.id) : void playEffect(item)
                    }
                  >
                    <IconPlayerPlay aria-hidden="true" />
                  </IconButton>
                  <span className={styles.panelTrackName}>
                    {item.name}
                    <small>{item.url ? "link" : "arquivo neste navegador"}</small>
                  </span>
                  <IconButton
                    label={`Tirar ${item.name}`}
                    onClick={() =>
                      edit(
                        (document) => removeAudioItem(document, item.id),
                        `${item.name} saiu do áudio.`,
                      )
                    }
                  >
                    <IconTrash aria-hidden="true" />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
          <form className={styles.panelInline} onSubmit={addUrl}>
            <input
              name="url"
              type="url"
              className={inputClass}
              aria-label="Link do áudio"
              onChange={() => setError(null)}
              placeholder="https://…"
            />
            <button
              type="submit"
              className={`${styles.panelInk} pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']`}
            >
              Pôr
            </button>
          </form>
          <TextButton onClick={() => fileRef.current?.click()}>
            <IconUpload aria-hidden="true" />
            Importar arquivo
          </TextButton>
          {error && (
            <p className={sheet.sheetError} role="alert">
              {error}
            </p>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="audio/*"
            className={styles.panelFile}
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => {
              void importFile(event.currentTarget.files?.[0]);
              event.currentTarget.value = "";
            }}
          />
        </section>

        <section className={styles.panelSection} aria-label="Neste computador">
          <h3 className={styles.panelSectionTitle}>Neste computador</h3>
          <RangeRow
            label="Volume geral"
            value={preferences.volume}
            min={0}
            max={1}
            step={0.05}
            format={percent}
            onCommit={setMasterVolume}
          />
          <SwitchRow label="Sem som" checked={preferences.muted} onChange={setMuted} />
        </section>
      </div>
    </Card>
  );
}
