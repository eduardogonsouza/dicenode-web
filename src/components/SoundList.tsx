import {
  IconChevronDown,
  IconHeadphones,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconPlayerStopFilled,
  IconStar,
  IconStarFilled,
  IconTrash,
} from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Select } from "@/components/FormControls";
import { RangeRow, Row, SwitchRow, TextInput } from "@/components/PaperControls";
import { PanelNote } from "@/components/PanelText";
import { SearchField } from "@/components/SearchField";
import { Equalizer, percent, SOUND_ICONS, SoundRowButton } from "@/components/SoundParts";
import { TextButton } from "@/components/TextButton";
import type { TableSound } from "@/hooks/tabletop/useTableSound";
import type { VoiceStatus } from "@/types/sound";
import type { AudioLibraryItem, SceneAudio } from "@/types/tabletop";
import { CHANNEL_LABELS, SOUND_KINDS, SOUND_LABELS, type SoundKind } from "@/utils/sound/kinds";
import { soundingAmbience } from "@/utils/sound/sceneAudio";
import { ambientVoiceId, musicVoiceId, sourceOf } from "@/utils/sound/voices";
import { plural } from "@/utils/format";
import { searchBy } from "@/utils/search";
import { patchSound, removeSound, type SoundPatch } from "@/utils/tabletop/model/sounds";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";

const SEARCH_FROM = 7;

const EMPTY_TEXT: Record<SoundKind, string> = {
  music: "Nenhuma música ainda. Acrescente abaixo.",
  ambient: "Nenhum ambiente ainda. Chuva, taverna e vento tocam juntos, por cima da música.",
  sfx: "Nenhum efeito ainda. Toque num efeito quantas vezes quiser.",
  voice: "Nenhuma voz ainda. A música abaixa enquanto uma voz toca.",
  narration: "Nenhuma narração ainda. A música abaixa enquanto a narração toca.",
};

const KIND_OPTIONS = SOUND_KINDS.map((kind) => ({ value: kind, label: SOUND_LABELS[kind] }));

interface ChannelTabsProps {
  value: SoundKind;
  sounding: ReadonlySet<SoundKind>;
  onChange: (kind: SoundKind) => void;
}

export function ChannelTabs({ value, sounding, onChange }: ChannelTabsProps) {
  return (
    <div className="@container">
      <div
        className="grid grid-cols-5 @max-[300px]:grid-cols-6 @max-[300px]:[&>*]:col-span-2 @max-[300px]:[&>*:nth-child(n+4)]:col-span-3 gap-0.5 p-[3px] bg-bg border border-line-strong rounded-md"
        role="group"
        aria-label="Tipo de som"
      >
        {SOUND_KINDS.map((kind) => {
          const Icon = SOUND_ICONS[kind];
          const live = sounding.has(kind);
          return (
            <button
              key={kind}
              type="button"
              className="relative grid content-center justify-items-center gap-1.5 min-w-0 h-[52px] p-0 [font:600_var(--text-xs)/1_var(--font-sans)] text-muted bg-transparent border-0 rounded-sm cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] not-aria-pressed:hover:text-text not-aria-pressed:hover:bg-[#000] aria-pressed:text-text aria-pressed:bg-brand-soft aria-pressed:shadow-[inset_0_0_0_1px_var(--brand)] aria-pressed:[&_svg]:text-brand-ink focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2 [&_svg]:size-[18px]"
              aria-pressed={kind === value}
              aria-label={live ? `${CHANNEL_LABELS[kind]}, tocando agora` : undefined}
              onClick={() => onChange(kind)}
            >
              <Icon aria-hidden="true" stroke={1.8} />
              {CHANNEL_LABELS[kind]}
              {live && (
                <span
                  className="absolute top-2 left-[calc(50%+12px)] size-[7px] bg-brand-ink rounded-full"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface SoundEditorProps {
  item: AudioLibraryItem;
  queued: boolean;
  previewing: boolean;
  onQueue: (on: boolean) => void;
  onPreview: () => void;
  edit: EditDocument;
}

function SoundEditor({ item, queued, previewing, onQueue, onPreview, edit }: SoundEditorProps) {
  const patch = (next: SoundPatch) => edit((document) => patchSound(document, item.id, next));
  const onlyMusic = sourceOf(item)?.type === "youtube";
  return (
    <div className="grid gap-2.5 px-3 pt-1 pb-3">
      <TextInput
        label="Nome"
        value={item.name}
        maxLength={60}
        stack
        onCommit={(name) => patch({ name })}
      />
      {!onlyMusic && (
        <Row label="Tipo" stack>
          {(id) => (
            <Select
              id={id}
              value={item.kind}
              options={KIND_OPTIONS}
              onChange={(event) => patch({ kind: event.currentTarget.value as SoundKind })}
            />
          )}
        </Row>
      )}
      <RangeRow
        label="Volume deste som"
        value={item.volume}
        min={0}
        max={1}
        step={0.05}
        format={percent}
        onCommit={(volume) => patch({ volume })}
      />
      <SwitchRow
        label="Repetir sem parar"
        checked={item.loop}
        onChange={(loop) => patch({ loop })}
      />
      {item.kind === "music" && (
        <SwitchRow label="Na fila desta cena" checked={queued} onChange={onQueue} />
      )}
      <div className="flex flex-wrap gap-2 pt-1">
        <Button aria-pressed={previewing} onClick={onPreview}>
          <IconHeadphones aria-hidden="true" />
          {previewing ? "Parar de ouvir" : "Ouvir antes, só eu"}
        </Button>
        <Button
          tone="danger"
          onClick={() =>
            edit(
              (document) => removeSound(document, item.id),
              `${item.name} saiu da lista de sons.`,
            )
          }
        >
          <IconTrash aria-hidden="true" />
          Tirar da lista
        </Button>
      </div>
    </div>
  );
}

const STATUS_TEXT: Partial<Record<VoiceStatus, string>> = {
  loading: "Carregando…",
  blocked: "Esperando um toque na tela",
  error: "Não tocou",
};

interface SoundRowProps extends SoundEditorProps {
  on: boolean;
  status?: VoiceStatus;
  onPlay: () => void;
  onStop: () => void;
  onRetry: () => void;
}

function SoundRow({ on, status, onPlay, onStop, onRetry, ...editor }: SoundRowProps) {
  const { item, queued, edit } = editor;
  const [open, setOpen] = useState(false);
  const toggles = item.kind === "music" || item.kind === "ambient";
  const Icon = on && toggles ? IconPlayerPauseFilled : IconPlayerPlayFilled;
  const Star = item.favorite ? IconStarFilled : IconStar;
  const note = (on && status && STATUS_TEXT[status]) || (queued ? "Na fila" : null);
  return (
    <li
      className="bg-bg border border-line rounded-md data-on:bg-brand-soft data-on:border-brand"
      data-on={on || undefined}
    >
      <div className="flex">
        <button
          type="button"
          className="flex flex-1 items-center gap-3 min-w-0 min-h-11 py-1 px-3 text-left text-text bg-transparent border-0 rounded-md cursor-pointer not-in-data-on:hover:bg-[#000] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-[-2px] [&>svg]:flex-none [&>svg]:size-[18px] in-data-on:[&>svg]:text-brand-ink"
          aria-label={on && toggles ? `Parar ${item.name}` : `Tocar ${item.name}`}
          onClick={on && toggles ? onStop : onPlay}
        >
          <Icon aria-hidden="true" />
          <span className="grid flex-1 gap-0.5 min-w-0">
            <span className="truncate [font:600_var(--text-md)/1.3_var(--font-sans)]">
              {item.name}
            </span>
            {note && (
              <span className="truncate [font:500_var(--text-xs)/1.3_var(--font-sans)] text-muted">
                {note}
              </span>
            )}
          </span>
          {on && status === "playing" && <Equalizer />}
        </button>
        {on && !toggles && (
          <SoundRowButton aria-label={`Parar ${item.name}`} title="Parar" onClick={onStop}>
            <IconPlayerStopFilled aria-hidden="true" />
          </SoundRowButton>
        )}
        <SoundRowButton
          aria-label={`Favoritar ${item.name}`}
          aria-pressed={item.favorite === true}
          title="Favoritar"
          onClick={() =>
            edit((document) =>
              patchSound(document, item.id, { favorite: item.favorite ? undefined : true }),
            )
          }
        >
          <Star aria-hidden="true" />
        </SoundRowButton>
        <SoundRowButton
          aria-label={`Ajustar ${item.name}`}
          aria-expanded={open}
          title="Ajustar"
          onClick={() => setOpen(!open)}
        >
          <IconChevronDown aria-hidden="true" />
        </SoundRowButton>
      </div>
      {on && status === "error" && (
        <div className="px-3 pb-1.5">
          <TextButton onClick={onRetry}>Tentar tocar de novo</TextButton>
        </div>
      )}
      {open && <SoundEditor {...editor} />}
    </li>
  );
}

function voiceOfItem(item: AudioLibraryItem, audio: SceneAudio, shots: TableSound["shots"]) {
  if (item.kind === "music") {
    return audio.trackId === item.id && audio.status === "playing" ? musicVoiceId(item.id) : null;
  }
  if (item.kind === "ambient") {
    return soundingAmbience(audio).includes(item.id) ? ambientVoiceId(item.id) : null;
  }
  return shots.findLast((shot) => shot.itemId === item.id)?.id ?? null;
}

interface SoundListProps {
  kind: SoundKind;
  audio: SceneAudio;
  onAir: boolean;
  sound: TableSound;
  edit: EditDocument;
}

export function SoundList({ kind, audio, onAir, sound, edit }: SoundListProps) {
  const [query, setQuery] = useState("");
  const { scene, library, change } = sound;
  const all = library.filter((item) => item.kind === kind);
  const found = searchBy(all, query, ["name"]);
  const listed = query
    ? found
    : [...all.filter((item) => item.favorite), ...all.filter((item) => !item.favorite)];
  const voices = new Map(all.map((item) => [item.id, voiceOfItem(item, audio, sound.shots)]));
  const sounding = [...voices.values()].filter((voice) => voice !== null).length;
  const resting = kind === "ambient" && audio.ambienceStopped ? audio.ambience.length : 0;

  if (all.length === 0) {
    return <PanelNote>{EMPTY_TEXT[kind]}</PanelNote>;
  }
  return (
    <div className="grid gap-2">
      {all.length >= SEARCH_FROM && (
        <SearchField
          label={`Procurar em ${CHANNEL_LABELS[kind]}`}
          placeholder="Procurar pelo nome"
          value={query}
          onChange={setQuery}
          icon
        />
      )}
      {resting > 0 && (
        <Button onClick={() => change(scene.id, () => ({ ambienceStopped: false }))}>
          <IconPlayerPlayFilled aria-hidden="true" />
          {resting === 1 ? "Voltar com o ambiente" : `Voltar com os ${resting} ambientes`}
        </Button>
      )}
      {listed.length === 0 && <PanelNote>Nenhum som com esse nome.</PanelNote>}
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-1 m-0 p-0 list-none">
        {listed.map((item) => {
          const voice = voices.get(item.id) ?? null;
          return (
            <SoundRow
              key={item.id}
              item={item}
              on={voice !== null}
              status={
                voice !== null && (onAir || kind !== "music")
                  ? sound.statuses.get(voice)
                  : undefined
              }
              queued={audio.playlist.includes(item.id)}
              previewing={sound.previewing === item.id}
              onPlay={() => sound.start(scene.id, item)}
              onStop={() => sound.stop(scene.id, item)}
              onRetry={() => voice && sound.retry(voice)}
              onQueue={(on) =>
                change(scene.id, ({ playlist }) => ({
                  playlist: on
                    ? [...playlist, item.id]
                    : playlist.filter((listedId) => listedId !== item.id),
                }))
              }
              onPreview={() => sound.preview(item)}
              edit={edit}
            />
          );
        })}
      </ul>
      {sounding > 1 && (
        <TextButton onClick={() => sound.stopChannel(scene.id, kind)}>
          <IconPlayerStopFilled aria-hidden="true" />
          Parar {plural(sounding, "som", "sons")} de {CHANNEL_LABELS[kind].toLowerCase()}
        </TextButton>
      )}
    </div>
  );
}
