import { IconDownload, IconPackageImport, IconVolume, IconVolumeOff } from "@tabler/icons-react";
import { useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/Button";
import { Select } from "@/components/FormControls";
import { PanelError, PanelNote } from "@/components/PanelText";
import { Range, RangeRow, SwitchRow } from "@/components/PaperControls";
import { percent, SoundGroup, SoundRowButton } from "@/components/SoundParts";
import { useDraft } from "@/hooks/useDraft";
import type { useSoundFiles } from "@/hooks/tabletop/useSoundFiles";
import type { EditorStore } from "@/types/editor";
import type { SoundOutput } from "@/types/sound";
import type { SoundMixer as Mixer } from "@/types/tabletop";
import type { FetchSoundFile } from "@/utils/sound/files";
import { CHANNEL_LABELS, SOUND_KINDS, type SoundKind } from "@/utils/sound/kinds";
import { setSoundPreferences, useSoundPreferences } from "@/utils/sound/preferences";
import { downloadSounds } from "@/utils/tabletop/editor/documentFiles";
import { MAX_SOUND_FADE } from "@/utils/tabletop/model/limits";
import { withChannel, withMixer } from "@/utils/tabletop/model/sounds";

const ONLINE_OUTPUTS: { value: SoundOutput; label: string }[] = [
  { value: "all", label: "Todos: eu e quem joga online" },
  { value: "online", label: "Só quem joga online" },
  { value: "screen", label: "Só a tela dos jogadores (TV)" },
  { value: "master", label: "Só eu" },
];

const LOCAL_OUTPUTS: { value: SoundOutput; label: string }[] = [
  { value: "all", label: "Esta janela" },
  { value: "screen", label: "A tela dos jogadores (TV)" },
];

const OUTPUT_NOTES: Record<SoundOutput, string> = {
  all: "A tela dos jogadores aberta neste computador fica muda, para o som não sair em dobro.",
  online: "Este computador fica mudo.",
  screen: "Só a tela dos jogadores aberta neste computador toca. Use com a TV ou a caixa de som.",
  master: "Ninguém mais ouve.",
};

const seconds = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

interface ChannelRowProps {
  kind: SoundKind;
  channel: Mixer["channels"][SoundKind];
  onPatch: (patch: Partial<Mixer["channels"][SoundKind]>) => void;
}

function ChannelRow({ kind, channel, onPatch }: ChannelRowProps) {
  const [draft, setDraft] = useDraft(channel.volume);
  const label = CHANNEL_LABELS[kind];
  const Icon = channel.muted ? IconVolumeOff : IconVolume;
  return (
    <div
      className="flex items-center gap-2.5 data-muted:[&>:not(button)]:opacity-50"
      data-muted={channel.muted || undefined}
    >
      <span className="flex-none w-[68px] [font:600_var(--text-sm)/1.2_var(--font-sans)]">
        {label}
      </span>
      <Range
        label={`Volume de ${label}`}
        value={draft}
        min={0}
        max={1}
        step={0.05}
        onChange={setDraft}
        onCommit={(volume) => onPatch({ volume })}
        valueText={percent(draft)}
      />
      <span className="flex-none min-w-11 text-[length:var(--text-xs)] font-bold leading-none text-right tabular-nums">
        {percent(draft)}
      </span>
      <SoundRowButton
        aria-label={`Silenciar ${label}`}
        aria-pressed={channel.muted}
        title={channel.muted ? "Voltar o som" : "Silenciar"}
        onClick={() => onPatch({ muted: !channel.muted })}
      >
        <Icon aria-hidden="true" />
      </SoundRowButton>
    </div>
  );
}

interface SoundMixerProps {
  store: EditorStore;
  mixer: Mixer;
  output: SoundOutput;
  remote: boolean;
  onOutput: (output: SoundOutput) => void;
  files: ReturnType<typeof useSoundFiles>;
  fetchFile?: FetchSoundFile;
}

export function SoundMixer({
  store,
  mixer,
  output,
  remote,
  onOutput,
  files,
  fetchFile,
}: SoundMixerProps) {
  const packageRef = useRef<HTMLInputElement>(null);
  const preferences = useSoundPreferences();
  const options = remote ? ONLINE_OUTPUTS : LOCAL_OUTPUTS;
  const shownOutput = options.some(({ value }) => value === output) ? output : "all";
  const { audioLibrary } = store.getSnapshot().document;

  return (
    <>
      <div className="grid gap-1">
        {SOUND_KINDS.map((kind) => (
          <ChannelRow
            key={kind}
            kind={kind}
            channel={mixer.channels[kind]}
            onPatch={(patch) => store.navigate((current) => withChannel(current, kind, patch))}
          />
        ))}
      </div>
      <SwitchRow
        label="Baixar a música quando alguém fala"
        checked={mixer.ducking}
        onChange={(ducking) => store.navigate((current) => withMixer(current, { ducking }))}
      />
      <RangeRow
        label="Troca suave entre músicas"
        value={mixer.fade}
        min={0}
        max={MAX_SOUND_FADE}
        step={0.2}
        format={(fade) => `${seconds.format(fade)} s`}
        onCommit={(fade) => store.navigate((current) => withMixer(current, { fade }))}
      />

      <SoundGroup title="Onde sai o som">
        <Select
          className="w-full h-11"
          aria-label="Onde sai o som"
          value={shownOutput}
          options={options}
          onChange={(event) => onOutput(event.currentTarget.value as SoundOutput)}
        />
        <PanelNote>{OUTPUT_NOTES[shownOutput]}</PanelNote>
      </SoundGroup>

      <SoundGroup title="Som neste computador">
        <RangeRow
          label="Volume geral"
          value={preferences.volume}
          min={0}
          max={1}
          step={0.05}
          format={percent}
          onCommit={(volume) => setSoundPreferences({ volume })}
        />
        <SwitchRow
          label="Desligar o som"
          checked={preferences.muted}
          onChange={(muted) => setSoundPreferences({ muted })}
        />
      </SoundGroup>

      <SoundGroup title="Pacote de sons">
        <PanelNote>Um arquivo com todos os sons da lista, para levar a outra mesa.</PanelNote>
        <div className="grid grid-cols-2 gap-2">
          <Button
            className="px-2"
            disabled={audioLibrary.length === 0}
            onClick={() =>
              void downloadSounds(store.getSnapshot().document, fetchFile).catch(() =>
                toast("Não deu para baixar o pacote de sons. Tente de novo."),
              )
            }
          >
            <IconDownload aria-hidden="true" />
            Baixar
          </Button>
          <Button
            className="px-2"
            disabled={files.importing !== null}
            onClick={() => packageRef.current?.click()}
          >
            <IconPackageImport aria-hidden="true" />
            Abrir
          </Button>
        </div>
        {files.errors.map((error) => (
          <PanelError key={error} role="alert">
            <span>{error}</span>
          </PanelError>
        ))}
        <input
          ref={packageRef}
          type="file"
          accept=".dicenode"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            void files.importFiles([...(event.currentTarget.files ?? [])], "music");
            event.currentTarget.value = "";
          }}
        />
      </SoundGroup>
    </>
  );
}
