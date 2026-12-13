import { IconArchive, IconCheck, IconId } from "@tabler/icons-react";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import sheet from "@/styles/components.module.scss";
import { setPlayStyle } from "@/api/settings";
import { describeError } from "@/api/describeError";
import { useSession } from "@/utils/session/store";
import type { PlayStyle } from "@/types/auth";
import styles from "@/styles/pages.module.scss";
import { PLAY_STYLES } from "@/utils/shell/playStyle";

const NOTES: Record<PlayStyle, { icons: (typeof IconId)[]; pins: string }> = {
  play: { icons: [IconId], pins: "Agentes" },
  master: { icons: [IconArchive], pins: "Bestiário" },
  both: { icons: [IconId, IconArchive], pins: "Agentes e Bestiário" },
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
    >
      <p className={styles.playStyleLead}>
        Escolha uma opção. O menu passa a mostrar só o que serve para ela.
      </p>
      <div
        className={`${styles.playStyleOptions} max-sm:gap-2`}
        role="group"
        aria-label="Jogar ou mestrar"
      >
        {PLAY_STYLES.map(({ value, label }) => {
          const { icons } = NOTES[value];
          return (
            <button
              key={value}
              type="button"
              className={`${styles.playStyleNote} max-sm:min-h-[92px] max-sm:p-2.5 max-sm:text-[length:var(--text-md)]`}
              aria-pressed={picked === value}
              onClick={() => setPicked(value)}
            >
              <span className={`${styles.playStyleIcons} max-sm:[&_svg]:size-5`}>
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
          tone="primary"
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
