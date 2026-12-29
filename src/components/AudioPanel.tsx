import {
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconPlus,
  IconUpload,
  IconVolume,
} from "@tabler/icons-react";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { z } from "zod";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { OptionsMenu } from "@/components/OptionsMenu";
import { setMasterVolume, setMuted, useAudioPreferences } from "@/utils/tabletop/editor/audio";
import { storeAudio } from "@/utils/tabletop/editor/persistence";
import { MAX_AUDIO_BYTES } from "@/utils/tabletop/model/limits";
import { addAudioItem, removeAudioItem, setAudioVolume } from "@/utils/tabletop/model/library";
import { patchSceneSection } from "@/utils/tabletop/model/operations";
import type { AudioLibraryItem, TabletopScene } from "@/types/tabletop";
import { Choice, PaperInput, Range, RangeRow, SwitchRow } from "@/components/PaperControls";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import { PanelNote, PanelError } from "@/components/PanelText";

const audioUrl = z.url({ protocol: /^https?$/ });
const PLAYER_PAGE_HOSTS = [
  "youtube.com",
  "youtu.be",
  "vimeo.com",
  "twitch.tv",
  "tiktok.com",
  "spotify.com",
  "soundcloud.com",
];

interface AudioPanelProps {
  scene: TabletopScene;
  liveScene: TabletopScene;
  library: AudioLibraryItem[];
  playEffect: (item: AudioLibraryItem) => void;
  edit: EditDocument;
}

type AudioKind = AudioLibraryItem["kind"];

const KINDS = [
  { value: "music", label: "Música" },
  { value: "sfx", label: "Efeito" },
] as const;

const percent = (value: number) => `${Math.round(value * 100)}%`;

function isPlayerPageLink(url: string) {
  const host = new URL(url).hostname;
  return PLAYER_PAGE_HOSTS.some((page) => host === page || host.endsWith(`.${page}`));
}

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

function Equalizer() {
  return (
    <span
      className="flex flex-none items-end gap-[3px] h-4 *:w-[3px] *:h-full *:origin-bottom *:bg-brand-ink *:animate-equalizer"
      aria-hidden="true"
    >
      <i />
      <i className="[animation-delay:-0.4s]" />
      <i className="[animation-delay:-0.2s]" />
    </span>
  );
}

interface TrackRowProps {
  item: AudioLibraryItem;
  current: boolean;
  playing: boolean;
  onPlay: () => void;
  edit: EditDocument;
}

function TrackRow({ item, current, playing, onPlay, edit }: TrackRowProps) {
  const [tuning, setTuning] = useState(false);
  const music = item.kind === "music";
  const Icon = current ? IconPlayerPauseFilled : IconPlayerPlayFilled;
  const musicLabel = current ? `Tirar ${item.name} da cena` : `Usar ${item.name} nesta cena`;
  return (
    <li
      className="bg-bg border border-line rounded-md data-current:bg-brand-soft data-current:border-brand"
      data-current={current || undefined}
    >
      <div className="flex">
        <button
          type="button"
          className="flex flex-1 items-center gap-3 min-w-0 min-h-11 px-3 text-left text-text bg-transparent border-0 rounded-md cursor-pointer not-in-data-current:hover:bg-[#000] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-[-2px] [&_svg]:flex-none [&_svg]:size-[18px] in-data-current:[&_svg]:text-brand-ink"
          aria-label={music ? musicLabel : `Tocar ${item.name}`}
          aria-pressed={music ? current : undefined}
          title={item.url ? "Toca de um link" : "Arquivo guardado neste navegador"}
          onClick={onPlay}
        >
          <Icon aria-hidden="true" />
          <span className="flex-1 min-w-0 truncate [font:600_var(--text-md)/1.35_var(--font-sans)]">
            {item.name}
          </span>
          {playing && <Equalizer />}
        </button>
        <OptionsMenu
          label={`Opções de ${item.name}`}
          triggerClassName="grid flex-none place-items-center w-9 pointer-coarse:w-11 p-0 text-muted bg-transparent border-0 rounded-md cursor-pointer hover:text-text hover:bg-hover focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-[-2px] [&_svg]:size-[18px]"
          options={[
            {
              label: tuning ? "Fechar o volume" : `Volume: ${percent(item.volume)}`,
              onSelect: () => setTuning(!tuning),
            },
            {
              label: `Tirar ${item.name} da lista`,
              danger: true,
              onSelect: () =>
                edit(
                  (document) => removeAudioItem(document, item.id),
                  `${item.name} saiu da lista de sons.`,
                ),
            },
          ]}
        />
      </div>
      {tuning && (
        <div className="px-3 pb-2">
          <RangeRow
            label={music ? "Volume desta música" : "Volume deste efeito"}
            value={item.volume}
            min={0}
            max={1}
            step={0.05}
            format={percent}
            onCommit={(volume) => edit((document) => setAudioVolume(document, item.id, volume))}
          />
        </div>
      )}
    </li>
  );
}

function SceneVolume({ value, onCommit }: { value: number; onCommit: (value: number) => void }) {
  const [draft, setDraft] = useState(value);
  return (
    <div className="flex items-center gap-2.5 [&>svg]:flex-none [&>svg]:size-5">
      <IconVolume aria-hidden="true" stroke={1.8} />
      <Range
        label="Volume da música nesta cena"
        value={draft}
        min={0}
        max={1}
        step={0.05}
        onChange={setDraft}
        onCommit={onCommit}
        valueText={percent(draft)}
      />
    </div>
  );
}

function PanelGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-3 pt-3.5 border-t border-line" aria-label={title}>
      <h3 className="m-0 [font:700_var(--text-lg)/1.2_var(--font-sans)]">{title}</h3>
      {children}
    </section>
  );
}

export function AudioPanel({ scene, liveScene, library, edit, playEffect }: AudioPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<AudioKind>("music");
  const [error, setError] = useState<string | null>(null);
  const preferences = useAudioPreferences();
  const music = library.filter((item) => item.kind === "music");
  const effects = library.filter((item) => item.kind === "sfx");
  const current = library.find((item) => item.id === scene.audio.trackId);
  const sceneOnAir = liveScene.id === scene.id;

  const addUrl = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("url");
    const url = field instanceof HTMLInputElement ? field.value.trim() : "";
    if (!audioUrl.safeParse(url).success) {
      setError("Cole um link que comece com http:// ou https://.");
      return;
    }
    if (isPlayerPageLink(url)) {
      setError(
        "Esse link abre uma página, não o áudio, e não toca aqui. Use o link do arquivo de áudio (.mp3, .ogg) ou escolha um arquivo.",
      );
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
    <Card label="Áudio" title="Trilha">
      <div className="grid gap-3">
        {music.length === 0 ? (
          <PanelNote>Nenhuma música ainda. Cole um link ou escolha um arquivo abaixo.</PanelNote>
        ) : (
          <ul className="grid gap-1 m-0 p-0 list-none">
            {music.map((item) => {
              const chosen = item.id === current?.id;
              return (
                <TrackRow
                  key={item.id}
                  item={item}
                  current={chosen}
                  playing={chosen && sceneOnAir && !preferences.muted}
                  onPlay={() => setTrack(chosen ? null : item.id)}
                  edit={edit}
                />
              );
            })}
          </ul>
        )}
        {current && (
          <SceneVolume
            key={`${scene.id}:${scene.audio.volume}`}
            value={scene.audio.volume}
            onCommit={(volume) =>
              edit((document) => patchSceneSection(document, scene.id, "audio", { volume }))
            }
          />
        )}
        {!sceneOnAir && <PanelNote>Agora toca a música da cena que os jogadores veem.</PanelNote>}

        {effects.length > 0 && (
          <PanelGroup title="Efeitos sonoros">
            <ul className="grid gap-1 m-0 p-0 list-none">
              {effects.map((item) => (
                <TrackRow
                  key={item.id}
                  item={item}
                  current={false}
                  playing={false}
                  onPlay={() => playEffect(item)}
                  edit={edit}
                />
              ))}
            </ul>
          </PanelGroup>
        )}

        <PanelGroup title="Acrescentar som">
          <Choice
            label="Tipo de som"
            value={kind}
            options={KINDS}
            onChange={(next) => {
              setError(null);
              setKind(next);
            }}
          />
          <form
            className="flex items-center gap-2 [&>input]:flex-1 [&>input]:h-10"
            onSubmit={addUrl}
          >
            <PaperInput
              name="url"
              type="url"
              aria-label="Link do áudio"
              onChange={() => setError(null)}
              placeholder="Cole o link aqui"
            />
            <Button
              type="submit"
              className="flex-none w-10 pointer-coarse:w-11 px-0"
              aria-label="Adicionar"
            >
              <IconPlus aria-hidden="true" />
            </Button>
          </form>
          <Button onClick={() => fileRef.current?.click()}>
            <IconUpload aria-hidden="true" />
            Escolher arquivo
          </Button>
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
        </PanelGroup>

        <PanelGroup title="Som neste computador">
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
        </PanelGroup>
      </div>
    </Card>
  );
}
