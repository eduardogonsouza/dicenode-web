import { useMemo, useState } from "react";
import { Card } from "@/components/Card";
import { PanelNote } from "@/components/PanelText";
import { Choice } from "@/components/PaperControls";
import { SoundAdd } from "@/components/SoundAdd";
import { ChannelTabs, SoundList } from "@/components/SoundList";
import { SoundMixer } from "@/components/SoundMixer";
import { SoundPlayer } from "@/components/SoundPlayer";
import { useSoundFiles } from "@/hooks/tabletop/useSoundFiles";
import type { TableSound } from "@/hooks/tabletop/useTableSound";
import type { EditorStore } from "@/types/editor";
import type { SoundOutput } from "@/types/sound";
import type { FetchSoundFile } from "@/utils/sound/files";
import type { SoundKind } from "@/utils/sound/kinds";
import { knownSceneAudio } from "@/utils/sound/sceneAudio";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";

const VIEWS = [
  { value: "sounds", label: "Sons" },
  { value: "mixer", label: "Volumes e saída" },
] as const;

type PanelView = (typeof VIEWS)[number]["value"];

interface AudioPanelProps {
  store: EditorStore;
  sound: TableSound;
  output: SoundOutput;
  onOutput: (output: SoundOutput) => void;
  remote: boolean;
  signedIn: boolean;
  fetchFile?: FetchSoundFile;
  edit: EditDocument;
}

export function AudioPanel({
  store,
  sound,
  output,
  onOutput,
  remote,
  signedIn,
  fetchFile,
  edit,
}: AudioPanelProps) {
  const [view, setView] = useState<PanelView>("sounds");
  const [kind, setKind] = useState<SoundKind>("music");
  const files = useSoundFiles(store);
  const { scene, liveScene, library, voices } = sound;
  const audio = useMemo(() => knownSceneAudio(scene.audio, library), [scene.audio, library]);
  const track = library.find((item) => item.id === audio.trackId);
  const onAir = liveScene.id === scene.id;
  const knownAssets = useMemo(
    () => new Set(library.flatMap(({ assetId }) => assetId ?? [])),
    [library],
  );

  return (
    <Card label="Áudio">
      <Choice label="Parte do painel" value={view} options={VIEWS} onChange={setView} wide />
      {view === "sounds" ? (
        <>
          <ChannelTabs
            value={kind}
            sounding={new Set(voices.filter(({ paused }) => !paused).map((voice) => voice.kind))}
            onChange={setKind}
          />
          {kind === "music" && track && (
            <SoundPlayer track={track} audio={audio} onAir={onAir} sound={sound} />
          )}
          {!onAir && (kind === "music" || kind === "ambient") && (
            <PanelNote>
              Agora tocam a música e os ambientes da cena que os jogadores veem.
            </PanelNote>
          )}
          <SoundList key={kind} kind={kind} audio={audio} onAir={onAir} sound={sound} edit={edit} />
          <SoundAdd kind={kind} files={files} knownAssets={signedIn ? knownAssets : null} />
        </>
      ) : (
        <SoundMixer
          store={store}
          mixer={sound.mixer}
          output={output}
          remote={remote}
          onOutput={onOutput}
          files={files}
          fetchFile={fetchFile}
        />
      )}
    </Card>
  );
}
