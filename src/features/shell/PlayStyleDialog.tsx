import { IconArchive, IconCheck, IconId } from "@tabler/icons-react";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import sheet from "@/components/components.module.scss";
import { setPlayStyle } from "@/features/settings/api";
import { describeError } from "@/lib/api/describeError";
import { useSession } from "@/lib/session/store";
import type { PlayStyle } from "@/types/session";
import styles from "../pages.module.scss";
import { PLAY_STYLES } from "./playStyle";

const NOTES: Record<PlayStyle, { color: string; icons: (typeof IconId)[]; pins: string }> = {
  play: { color: "green", icons: [IconId], pins: "Agentes" },
  master: { color: "rose", icons: [IconArchive], pins: "Bestiário" },
  both: { color: "yellow", icons: [IconId, IconArchive], pins: "Agentes e Bestiário" },
};

export function PlayStyleDialog() {
  const unanswered = useSession()?.profile.playStyle === null;
  const [dismissed, setDismissed] = useState(false);
  const [picked, setPicked] = useState<PlayStyle | null>(null);
  const save = useMutation({ mutationFn: setPlayStyle });
  const reading = PLAY_STYLES.find((style) => style.value === picked);

  return (
    <Dialog
      open={unanswered && !dismissed}
      onOpenChange={(open) => setDismissed(!open)}
      title="Como você vai usar o DiceNode?"
      wide
    >
      <p className={styles.playStyleLead}>
        Escolha uma opção. O menu passa a mostrar só o que serve para ela.
      </p>
      <div className={styles.playStyleCork} role="group" aria-label="Jogar ou mestrar">
        {PLAY_STYLES.map(({ value, label }) => {
          const { color, icons } = NOTES[value];
          return (
            <button
              key={value}
              type="button"
              className={`${styles.appShellNote} ${styles.playStyleNote}`}
              data-color={color}
              aria-pressed={picked === value}
              onClick={() => setPicked(value)}
            >
              <span className={styles.playStyleIcons}>
                {icons.map((Icon, index) => (
                  <Icon key={index} aria-hidden="true" />
                ))}
              </span>
              {label}
            </button>
          );
        })}
      </div>
      <p className={styles.playStyleReading} aria-live="polite">
        {reading ? (
          <>
            <strong>No menu: {NOTES[reading.value].pins}.</strong> {reading.hint}
          </>
        ) : (
          "Nenhuma opção selecionada."
        )}
      </p>
      {save.isError && (
        <p className={sheet.sheetError} role="alert">
          {describeError(save.error)}
        </p>
      )}
      <div className={styles.playStyleFoot}>
        <span>Dá para trocar depois em Configurações.</span>
        <Button
          tone="ink"
          disabled={!picked || save.isPending}
          onClick={() => picked && save.mutate(picked)}
        >
          <IconCheck aria-hidden="true" />
          {save.isPending ? "Salvando…" : "Selecionar"}
        </Button>
      </div>
    </Dialog>
  );
}
