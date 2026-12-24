import {
  IconMusicOff,
  IconPlayerPlay,
  IconTrash,
  IconUpload,
  IconVolume,
} from "@tabler/icons-react";
import { useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import { Card } from "@/components/Card";
import { setMasterVolume, setMuted, useAudioPreferences } from "@/utils/tabletop/editor/audio";
import { storeAudio } from "@/utils/tabletop/editor/persistence";
import { MAX_AUDIO_BYTES } from "@/utils/tabletop/model/limits";
import { addAudioItem, removeAudioItem, setAudioVolume } from "@/utils/tabletop/model/library";
import { patchSceneSection } from "@/utils/tabletop/model/operations";
import type { AudioLibraryItem, TabletopScene } from "@/types/tabletop";
import { Choice, RangeRow, SwitchRow, PaperInput } from "@/components/PaperControls";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import { PANEL_INK, PANEL_INK_SIZE } from "@/components/panelClasses";
import { IconButton } from "@/components/IconButton";
import { TextButton } from "@/components/TextButton";
import { PanelTitle, PanelNote, PanelError } from "@/components/PanelText";

const audioUrl = z.url({ protocol: /^https?$/ });

interface AudioPanelProps {
  scene: TabletopScene;
  liveScene: TabletopScene;
  library: AudioLibraryItem[];
  playEffect: (item: AudioLibraryItem) => void;
  edit: EditDocument;
}

type AudioKind = AudioLibraryItem["kind"];

const ADD_BUTTON = [
  PANEL_INK,
  PANEL_INK_SIZE,
  "pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']",
].join(" ");

const TRACK = [
  "grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-1.5 min-h-[var(--control-height,30px)] border-b border-line",
  "data-current:bg-brand-soft data-current:shadow-[inset_0_0_0_1px_var(--brand)]",
].join(" ");

const TRACK_VOLUME = "col-span-full px-2 pb-2";

const TRACK_NAME = [
  "overflow-hidden [font:400_var(--text-sm)/1.2_var(--font-sans)] text-ellipsis whitespace-nowrap",
  "[&_small]:block [&_small]:truncate [&_small]:text-[length:var(--text-xs)] [&_small]:text-muted",
].join(" ");

const KINDS = [
  { value: "music", label: "Música" },
  { value: "sfx", label: "Efeito sonoro" },
] as const;

const percent = (value: number) => `${Math.round(value * 100)}%`;

function nameFromUrl(url: string) {
  try {
    const last = new URL(url).pathname.split("/").filter(Boolean).at(-1);
    return decodeURIComponent(last ?? "").replace(/\.[^.]+$/, "") || "Áudio";
  } catch {
    return "Áudio";
  }
}

function storageFailure(error: unknown) {
  const full = error instanceof DOMException && error.name === "QuotaExceededError";
  return full
    ? "Falta espaço neste computador para guardar o arquivo. Libere espaço ou tire sons da lista e tente de novo."
    : "Este navegador não deixou guardar o arquivo. A janela anônima costuma impedir; tente numa janela comum.";
}

export function AudioPanel({ scene, liveScene, library, edit, playEffect }: AudioPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<AudioKind>("music");
  const [error, setError] = useState<string | null>(null);
  const [tuningId, setTuningId] = useState<string | null>(null);
  const preferences = useAudioPreferences();
  const tracks = library.filter((item) => item.kind === kind);
  const current = library.find((item) => item.id === scene.audio.trackId);

  const addUrl = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("url");
    const url = field instanceof HTMLInputElement ? field.value.trim() : "";
    if (!audioUrl.safeParse(url).success) {
      setError("Cole um link que comece com http:// ou https://.");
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
    } catch (failure) {
      setError(storageFailure(failure));
    }
  };

  const setTrack = (trackId: string | null) =>
    edit((document) => patchSceneSection(document, scene.id, "audio", { trackId }));

  return (
    <Card label="Áudio">
      <div className="grid gap-1">
        <PanelNote>
          {current ? `Música desta cena: ${current.name}.` : "Esta cena está sem música."}
          {liveScene.id !== scene.id && " Agora toca a música da cena que os jogadores veem."}
        </PanelNote>
        {current && (
          <>
            <RangeRow
              label="Volume da música nesta cena"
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
              Tirar a música da cena
            </TextButton>
          </>
        )}

        <section className="grid gap-1 mt-2.5" aria-label="Sons">
          <PanelTitle>Sons</PanelTitle>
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
            <PanelNote>
              {kind === "music"
                ? "Nenhuma música ainda. Cole um link ou escolha um arquivo."
                : "Nenhum efeito sonoro ainda, como porta rangendo ou trovão."}
            </PanelNote>
          ) : (
            <ul className="m-0 p-0 list-none">
              {tracks.map((item) => (
                <li
                  key={item.id}
                  className={TRACK}
                  data-current={item.id === scene.audio.trackId || undefined}
                >
                  <IconButton
                    label={
                      item.kind === "music" ? `Usar ${item.name} nesta cena` : `Tocar ${item.name}`
                    }
                    onClick={() => (item.kind === "music" ? setTrack(item.id) : playEffect(item))}
                  >
                    <IconPlayerPlay aria-hidden="true" />
                  </IconButton>
                  <span className={TRACK_NAME}>
                    {item.name}
                    <small>{item.url ? "link" : "arquivo guardado neste navegador"}</small>
                  </span>
                  <IconButton
                    label={`Volume de ${item.name}: ${percent(item.volume)}`}
                    aria-expanded={tuningId === item.id}
                    onClick={() => setTuningId(tuningId === item.id ? null : item.id)}
                  >
                    <IconVolume aria-hidden="true" />
                  </IconButton>
                  <IconButton
                    label={`Tirar ${item.name} da lista`}
                    onClick={() =>
                      edit(
                        (document) => removeAudioItem(document, item.id),
                        `${item.name} saiu da lista de sons.`,
                      )
                    }
                  >
                    <IconTrash aria-hidden="true" />
                  </IconButton>
                  {tuningId === item.id && (
                    <div className={TRACK_VOLUME}>
                      <RangeRow
                        label={
                          item.kind === "music" ? "Volume desta música" : "Volume deste efeito"
                        }
                        value={item.volume}
                        min={0}
                        max={1}
                        step={0.05}
                        format={percent}
                        onCommit={(volume) =>
                          edit((document) => setAudioVolume(document, item.id, volume))
                        }
                      />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          <form className="flex items-center gap-2 [&>input]:flex-1" onSubmit={addUrl}>
            <PaperInput
              name="url"
              type="url"
              aria-label="Link do áudio"
              onChange={() => setError(null)}
              placeholder="Cole o link aqui"
            />
            <button type="submit" className={ADD_BUTTON}>
              Adicionar
            </button>
          </form>
          <TextButton onClick={() => fileRef.current?.click()}>
            <IconUpload aria-hidden="true" />
            Escolher arquivo do computador
          </TextButton>
          {error && <PanelError role="alert">{error}</PanelError>}
          <input
            ref={fileRef}
            type="file"
            accept="audio/*"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => {
              void importFile(event.currentTarget.files?.[0]);
              event.currentTarget.value = "";
            }}
          />
        </section>

        <section className="grid gap-1 mt-2.5" aria-label="Som neste computador">
          <PanelTitle>Som neste computador</PanelTitle>
          <RangeRow
            label="Volume geral"
            value={preferences.volume}
            min={0}
            max={1}
            step={0.05}
            format={percent}
            onCommit={setMasterVolume}
          />
          <SwitchRow label="Desligar o som" checked={preferences.muted} onChange={setMuted} />
        </section>
      </div>
    </Card>
  );
}
