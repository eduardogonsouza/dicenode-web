import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { describeError } from "@/api/describeError";
import { setPlayStyle } from "@/api/settings";
import { PanelError } from "@/components/PanelText";
import { Choice, PaperSwitch, Range } from "@/components/PaperControls";
import { SHEET_SCALES, setSheetScale, useSheetScale } from "@/utils/characters/sheetScale";
import { useSession } from "@/utils/session/store";
import { setMotionMode, useMotionMode } from "@/utils/shell/motion";
import { setSoundPreferences, useSoundPreferences } from "@/utils/sound/preferences";
import { setFollowTurn, useFollowTurn } from "@/utils/tabletop/editor/preferences";
import { SettingRow } from "./SettingRow";

const PLAY_OPTIONS = [
  { value: "play", label: "Jogo" },
  { value: "master", label: "Mestro" },
  { value: "both", label: "Os dois" },
] as const;

function PlayStyleRow() {
  const current = useSession()?.profile.playStyle ?? "both";
  const save = useMutation({ mutationFn: setPlayStyle });
  return (
    <SettingRow
      name="Você joga ou mestra?"
      detail="Muda o que aparece primeiro."
      action={
        <Choice
          label="Jogar ou mestrar"
          value={save.isPending ? save.variables : current}
          options={PLAY_OPTIONS}
          onChange={save.mutate}
        />
      }
    >
      {save.isError && <PanelError role="alert">{describeError(save.error)}</PanelError>}
    </SettingRow>
  );
}

function FontSizeRow() {
  const scale = useSheetScale();
  const step = SHEET_SCALES.findIndex(({ value }) => value === scale);
  return (
    <SettingRow
      name="Tamanho da letra"
      detail="Fichas, catálogo e textos longos, neste aparelho."
      action={
        <span className="flex flex-none w-full md:w-[210px]">
          <Range
            label="Tamanho da letra"
            value={step}
            min={0}
            max={SHEET_SCALES.length - 1}
            step={1}
            valueText={SHEET_SCALES[step]?.label}
            onChange={(next) => setSheetScale(SHEET_SCALES[next]?.value ?? "1")}
          />
        </span>
      }
    >
      <p
        className="m-0 py-3.5 px-4 [font:400_var(--text-control)/1.45_var(--font-sans)] text-text bg-bg border border-line rounded-md"
        style={{ zoom: scale }}
      >
        A porta do porão só abre por dentro.
      </p>
    </SettingRow>
  );
}

function VolumeRow({ volume }: { volume: number }) {
  const [dragged, setDragged] = useState<number | null>(null);
  const shown = `${Math.round((dragged ?? volume) * 100)}%`;
  return (
    <SettingRow
      name="Volume da mesa"
      detail={<span className="tabular-nums">{shown}</span>}
      action={
        <span className="flex flex-none w-full md:w-[210px]">
          <Range
            label="Volume da mesa"
            value={dragged ?? volume}
            min={0}
            max={1}
            step={0.05}
            valueText={shown}
            onChange={setDragged}
            onCommit={(next) => {
              setSoundPreferences({ volume: next });
              setDragged(null);
            }}
          />
        </span>
      }
    />
  );
}

interface ToggleRowProps {
  name: string;
  detail: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function ToggleRow({ name, detail, checked, onChange }: ToggleRowProps) {
  return (
    <SettingRow
      name={name}
      detail={detail}
      action={<PaperSwitch aria-label={name} checked={checked} onCheckedChange={onChange} />}
    />
  );
}

export function PreferencesSection() {
  const motion = useMotionMode();
  const audio = useSoundPreferences();
  const followTurn = useFollowTurn();
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] m-0 p-0 list-none">
      <PlayStyleRow />
      <FontSizeRow />
      <ToggleRow
        name="Seguir o turno no mapa"
        detail="O mapa do mestre vai até o token da vez. Os jogadores não veem."
        checked={followTurn}
        onChange={setFollowTurn}
      />
      <ToggleRow
        name="Reduzir movimento"
        detail="Desliga animações, mesmo que o aparelho permita."
        checked={motion === "always"}
        onChange={(reduced) => setMotionMode(reduced ? "always" : "device")}
      />
      <VolumeRow volume={audio.volume} />
      <ToggleRow
        name="Mudo"
        detail="Cala a mesa sem perder o volume escolhido."
        checked={audio.muted}
        onChange={(muted) => setSoundPreferences({ muted })}
      />
    </ul>
  );
}
