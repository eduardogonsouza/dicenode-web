import { IconCheck, IconIdBadge2, IconSkull } from "@tabler/icons-react";
import { useMutation } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { setPlayStyle } from "@/api/settings";
import { describeError } from "@/api/describeError";
import { useSession } from "@/utils/session/store";
import type { PlayStyle } from "@/types/auth";
import { PLAY_STYLES } from "@/utils/shell/playStyle";
import { PanelError } from "@/components/PanelText";

const NOTES: Record<PlayStyle, { icons: (typeof IconIdBadge2)[]; pins: string }> = {
  play: { icons: [IconIdBadge2], pins: "Agentes" },
  master: { icons: [IconSkull], pins: "Bestiário" },
  both: { icons: [IconIdBadge2, IconSkull], pins: "Agentes e Bestiário" },
};

export function PlayStyleDialog() {
  const unanswered = useSession()?.profile.playStyle === null;
  const [dismissed, setDismissed] = useState(false);
  const [picked, setPicked] = useState<PlayStyle | null>(null);
  const leadRef = useRef<HTMLParagraphElement>(null);
  const save = useMutation({ mutationFn: setPlayStyle });
  const reading = PLAY_STYLES.find((style) => style.value === picked);

  return (
    <Dialog
      open={unanswered && !dismissed}
      onOpenChange={(open) => setDismissed(!open)}
      title="Como você vai usar o DiceNode?"
      initialFocus={leadRef}
    >
      <p
        ref={leadRef}
        tabIndex={-1}
        className="m-0 [font:400_var(--text-md)/26px_var(--font-sans)] text-muted focus:outline-none"
      >
        Escolha uma opção. O menu passa a mostrar só o que serve para ela.
      </p>
      <div
        className="grid grid-cols-3 gap-2.5 mt-[13px] max-sm:gap-2"
        role="group"
        aria-label="Jogar ou mestrar"
      >
        {PLAY_STYLES.map(({ value, label }) => {
          const { icons } = NOTES[value];
          const selected = picked === value;
          return (
            <button
              key={value}
              type="button"
              className="grid content-between gap-3.5 min-h-[104px] p-3 [font:700_var(--text-lg)/1.2_var(--font-sans)] text-text text-start bg-raised border border-line-strong rounded-lg cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] hover:not-aria-pressed:not-disabled:bg-hover-raised hover:not-aria-pressed:not-disabled:border-muted aria-pressed:bg-brand-soft aria-pressed:border-brand aria-pressed:shadow-[inset_0_0_0_1px_var(--brand)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-3 disabled:cursor-default max-sm:min-h-[92px] max-sm:p-2.5 max-sm:text-[length:var(--text-md)]"
              aria-pressed={selected}
              onClick={() => setPicked(value)}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="flex flex-none gap-1.5 text-muted in-aria-pressed:text-brand-ink [&_svg]:flex-none sm:[&_svg]:size-[22px] max-sm:[&_svg]:size-5">
                  {icons.map((Icon, index) => (
                    <Icon key={index} aria-hidden="true" />
                  ))}
                </span>
                {selected && (
                  <span
                    className="flex-none grid place-items-center size-[22px] text-on-brand bg-brand rounded-[50%] [&_svg]:flex-none [&_svg]:size-3.5"
                    aria-hidden="true"
                  >
                    <IconCheck stroke={2.4} />
                  </span>
                )}
              </span>
              {label}
              <span className="-mt-2 [font:400_var(--text-sm)/1.35_var(--font-sans)] text-muted">
                No menu: {NOTES[value].pins}
              </span>
            </button>
          );
        })}
      </div>
      <p
        className="min-h-[52px] mt-[13px] mx-0 mb-0 [font:400_var(--text-md)/26px_var(--font-sans)] text-muted [&_strong]:text-text"
        aria-live="polite"
      >
        {reading ? reading.hint : "Escolha uma opção para continuar."}
      </p>
      {save.isError && <PanelError role="alert">{describeError(save.error)}</PanelError>}
      <div className="flex flex-wrap gap-y-2.5 gap-x-4 items-center justify-between mt-[13px] [font:400_var(--text-xs)/1.4_var(--font-sans)] text-muted">
        <span>Dá para trocar depois em Configurações.</span>
        <Button
          tone="primary"
          disabled={!picked || save.isPending}
          onClick={() => picked && save.mutate(picked)}
        >
          <IconCheck aria-hidden="true" />
          {save.isPending ? "Salvando…" : "Começar"}
        </Button>
      </div>
    </Dialog>
  );
}
