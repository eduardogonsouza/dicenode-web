import { useMutation } from "@tanstack/react-query";
import { describeError } from "@/api/describeError";
import { setPlayStyle } from "@/api/settings";
import { Choice, RangeRow, SwitchRow } from "@/components/PaperControls";
import { setMasterVolume, setMuted, useAudioPreferences } from "@/utils/tabletop/editor/audio";
import { setMotionMode, useMotionMode } from "@/utils/shell/motion";
import { setFollowTurn, useFollowTurn } from "@/utils/tabletop/editor/preferences";
import { PLAY_STYLES } from "@/utils/shell/playStyle";
import { SHEET_SCALES, setSheetScale, useSheetScale } from "@/utils/characters/sheetScale";
import { useSession } from "@/utils/session/store";
import { SettingRow } from "./SettingRow";
import sheet from "@/styles/components.module.scss";
import styles from "@/styles/settings.module.scss";

const MOTION_OPTIONS = [
  { value: "device", label: "Seguir o aparelho" },
  { value: "always", label: "Sempre reduzir" },
] as const;

const percent = (value: number) => `${Math.round(value * 100)}%`;

const HELP_CLASS = `${sheet.sheetMuted} text-(length:--text-sm)`;

function PlayStyleChoice() {
  const current = useSession()?.profile.playStyle ?? "both";
  const save = useMutation({ mutationFn: setPlayStyle });
  const value = save.variables ?? current;
  const shown = PLAY_STYLES.find((style) => style.value === value);
  return (
    <div className={sheet.sheetDialogForm}>
      <Choice label="Jogar ou mestrar" value={value} options={PLAY_STYLES} onChange={save.mutate} />
      <p className={HELP_CLASS}>{shown?.hint} O menu mostra só o que serve para isso.</p>
      {save.isError && (
        <p className={sheet.sheetError} role="alert">
          {describeError(save.error)}
        </p>
      )}
    </div>
  );
}

export function PreferencesSection() {
  const motion = useMotionMode();
  const audio = useAudioPreferences();
  const followTurn = useFollowTurn();
  const sheetScale = useSheetScale();
  return (
    <ul className={styles.settingsRows}>
      <SettingRow name="Jogar ou mestrar" value={<PlayStyleChoice />} />
      <SettingRow
        name="Reduzir movimento"
        value={
          <Choice
            label="Reduzir movimento"
            value={motion}
            options={MOTION_OPTIONS}
            onChange={setMotionMode}
          />
        }
      />
      <SettingRow
        name="Letra da ficha"
        value={
          <div className={sheet.sheetDialogForm}>
            <Choice
              label="Tamanho da letra da ficha"
              value={sheetScale}
              options={SHEET_SCALES}
              onChange={setSheetScale}
            />
            <p className={HELP_CLASS}>Vale para todas as fichas, só neste aparelho.</p>
          </div>
        }
      />
      <SettingRow
        name="Som da mesa"
        value={
          <div className={`${sheet.sheetDialogForm} w-full`}>
            <RangeRow
              label="Volume geral"
              value={audio.volume}
              min={0}
              max={1}
              step={0.05}
              format={percent}
              onCommit={setMasterVolume}
            />
            <SwitchRow label="Mudo" checked={audio.muted} onChange={setMuted} />
          </div>
        }
      />
      <SettingRow
        name="Vez no combate"
        value={
          <div className={sheet.sheetDialogForm}>
            <SwitchRow
              label="Levar meu mapa até o token da vez"
              checked={followTurn}
              onChange={setFollowTurn}
            />
            <p className={HELP_CLASS}>
              Só na sua tela de mestre: o token da vez ganha um anel e o mapa vai até ele. Os
              jogadores não veem.
            </p>
          </div>
        }
      />
    </ul>
  );
}
