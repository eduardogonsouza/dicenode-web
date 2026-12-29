import {
  IconArrowsShuffle,
  IconMusic,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconPlayerStopFilled,
  IconPlayerTrackNextFilled,
  IconPlayerTrackPrevFilled,
  IconRepeat,
  type TablerIcon,
} from "@tabler/icons-react";
import { useEffect, useState, type ComponentProps } from "react";
import { Range } from "@/components/PaperControls";
import { clockTime, Equalizer, percent } from "@/components/SoundParts";
import { useDraft } from "@/hooks/useDraft";
import type { TableSound } from "@/hooks/tabletop/useTableSound";
import type { AudioLibraryItem, SceneAudio } from "@/types/tabletop";
import { followsQueue } from "@/utils/sound/queue";
import { musicVoiceId } from "@/utils/sound/voices";

const TICK_MS = 250;

interface TransportButtonProps extends ComponentProps<"button"> {
  icon: TablerIcon;
  caption: string;
}

function TransportButton({ icon: Icon, caption, ...props }: TransportButtonProps) {
  return (
    <button
      type="button"
      className="grid content-center justify-items-center gap-1.5 min-w-0 h-[52px] p-0 [font:600_var(--text-xs)/1_var(--font-sans)] text-text bg-transparent border border-transparent rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] not-data-main:hover:bg-hover data-main:text-on-brand data-main:bg-brand data-main:hover:bg-brand-dark focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 disabled:text-(--disabled-text) disabled:cursor-not-allowed disabled:hover:bg-transparent [&_svg]:size-[18px]"
      {...props}
    >
      <Icon aria-hidden="true" />
      {caption}
    </button>
  );
}

interface QueueModeProps {
  icon: TablerIcon;
  caption: string;
  on: boolean;
  onChange: (on: boolean) => void;
}

function QueueMode({ icon: Icon, caption, on, onChange }: QueueModeProps) {
  return (
    <button
      type="button"
      className="flex items-center justify-center gap-2 min-w-0 h-11 py-0 px-2 [font:600_var(--text-sm)/1_var(--font-sans)] text-muted whitespace-nowrap bg-transparent border border-line-strong rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] hover:not-aria-pressed:bg-hover hover:not-aria-pressed:text-text aria-pressed:text-text aria-pressed:bg-brand-soft aria-pressed:border-brand aria-pressed:[&_svg]:text-brand-ink focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 [&_svg]:flex-none [&_svg]:size-4"
      aria-pressed={on}
      onClick={() => onChange(!on)}
    >
      <Icon aria-hidden="true" />
      {caption}
    </button>
  );
}

interface SeekBarProps {
  voiceId: string;
  running: boolean;
  position: TableSound["position"];
  onSeek: TableSound["seek"];
}

function SeekBar({ voiceId, running, position, onSeek }: SeekBarProps) {
  const [now, setNow] = useState(() => position(voiceId));
  const [dragged, setDragged] = useState<number | null>(null);

  useEffect(() => {
    if (!running) {
      return;
    }
    const timer = setInterval(() => setNow(position(voiceId)), TICK_MS);
    return () => clearInterval(timer);
  }, [running, voiceId, position]);

  const duration = now?.duration ?? 0;
  const time = Math.min(dragged ?? now?.time ?? 0, duration || Infinity);
  if (duration === 0) {
    return null;
  }
  return (
    <div className="flex items-center gap-2.5 [&>span]:flex-none [&>span]:min-w-8 [&>span]:[font-family:var(--font-sans)] [&>span]:text-[length:var(--text-xs)] [&>span]:font-semibold [&>span]:leading-none [&>span]:text-muted [&>span]:tabular-nums">
      <span>{clockTime(time)}</span>
      <Range
        label="Ponto da música"
        value={time}
        min={0}
        max={duration}
        step={1}
        valueText={`${clockTime(time)} de ${clockTime(duration)}`}
        onChange={setDragged}
        onCommit={(seconds) => {
          onSeek(voiceId, seconds);
          setNow({ time: seconds, duration });
          setDragged(null);
        }}
      />
      <span className="text-right">{clockTime(duration)}</span>
    </div>
  );
}

function SceneVolume({ value, onCommit }: { value: number; onCommit: (value: number) => void }) {
  const [draft, setDraft] = useDraft(value);
  return (
    <div className="flex items-center gap-2.5 [font:500_var(--text-sm)/1.2_var(--font-sans)] text-muted">
      <span className="flex-none">Volume</span>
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
      <span className="flex-none min-w-11 text-[length:var(--text-xs)] font-bold text-text text-right tabular-nums">
        {percent(draft)}
      </span>
    </div>
  );
}

interface SoundPlayerProps {
  track: AudioLibraryItem;
  audio: SceneAudio;
  onAir: boolean;
  sound: TableSound;
}

export function SoundPlayer({ track, audio, onAir, sound }: SoundPlayerProps) {
  const { scene, change, step } = sound;
  const { status, playlist, shuffle, repeat, volume } = audio;
  const playing = status === "playing";
  const queued = followsQueue(playlist, track.id);
  const voiceId = musicVoiceId(track.id);
  const patch = (next: Partial<SceneAudio>) => change(scene.id, () => next);

  return (
    <section
      className="grid gap-2 p-3 bg-bg border border-line rounded-md"
      aria-label="Música desta cena"
    >
      <div className="flex items-center gap-2.5 min-h-6 [&>svg]:flex-none [&>svg]:size-4 [&>svg]:text-muted">
        {playing && onAir ? <Equalizer /> : <IconMusic aria-hidden="true" />}
        <strong className="flex-1 min-w-0 truncate [font:700_var(--text-lg)/1.3_var(--font-sans)]">
          {track.name}
        </strong>
        {queued && (
          <span className="flex-none text-[length:var(--text-xs)] font-medium leading-[1.3] text-muted tabular-nums">
            {playlist.indexOf(track.id) + 1} de {playlist.length} na fila
          </span>
        )}
      </div>
      {onAir && status !== "stopped" && (
        <SeekBar
          key={voiceId}
          voiceId={voiceId}
          running={playing}
          position={sound.position}
          onSeek={sound.seek}
        />
      )}
      <div className="grid grid-flow-col auto-cols-fr gap-1">
        {queued && (
          <TransportButton
            icon={IconPlayerTrackPrevFilled}
            caption="Anterior"
            onClick={() => step(scene.id, -1)}
          />
        )}
        <TransportButton
          icon={playing ? IconPlayerPauseFilled : IconPlayerPlayFilled}
          caption={playing ? "Pausar" : "Tocar"}
          data-main
          onClick={() => (playing ? patch({ status: "paused" }) : sound.start(scene.id, track))}
        />
        <TransportButton
          icon={IconPlayerStopFilled}
          caption="Parar"
          disabled={status === "stopped"}
          onClick={() => sound.stop(scene.id, track)}
        />
        {queued && (
          <TransportButton
            icon={IconPlayerTrackNextFilled}
            caption="Próxima"
            onClick={() => step(scene.id, 1)}
          />
        )}
      </div>
      {queued && (
        <div className="grid grid-cols-2 gap-1">
          <QueueMode
            icon={IconArrowsShuffle}
            caption="Misturar"
            on={shuffle}
            onChange={(next) => patch({ shuffle: next })}
          />
          <QueueMode
            icon={IconRepeat}
            caption="Repetir fila"
            on={repeat}
            onChange={(next) => patch({ repeat: next })}
          />
        </div>
      )}
      <SceneVolume value={volume} onCommit={(next) => patch({ volume: next })} />
    </section>
  );
}
