import { IconPlayerStopFilled } from "@tabler/icons-react";
import { Equalizer } from "@/components/SoundParts";
import type { SoundVoice } from "@/types/sound";
import { plural } from "@/utils/format";

interface SoundChipProps {
  voices: readonly SoundVoice[];
  onOpen: () => void;
  onStop: () => void;
}

export function SoundChip({ voices, onOpen, onStop }: SoundChipProps) {
  const sounding = voices.filter(({ paused }) => !paused);
  const [first] = sounding;
  if (!first) {
    return null;
  }
  const others = sounding.length - 1;
  return (
    <div
      className="absolute z-2 top-[calc(var(--bar)+var(--strip,0px)+8px)] left-2 not-in-data-compact:top-[calc(var(--bar)+var(--edge))] not-in-data-compact:left-(--rail-space) flex max-w-[min(320px,calc(100%-16px))] not-in-data-compact:max-w-[min(320px,calc(100%-var(--rail-space)-var(--tray-space)-8px))] bg-bg border border-line rounded-md shadow-lg [&_button]:min-h-11"
      role="group"
      aria-label="Som tocando"
      data-board-chrome
    >
      <button
        type="button"
        className="flex items-center gap-2.5 min-w-0 py-0 px-3 [font:600_var(--text-sm)/1.2_var(--font-sans)] text-text bg-transparent border-0 rounded-l-md cursor-pointer hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-2px]"
        title="Abrir o painel Áudio"
        onClick={onOpen}
      >
        <Equalizer />
        <span className="truncate">{first.name}</span>
        {others > 0 && (
          <span className="flex-none text-muted">
            <span aria-hidden="true">+{others}</span>
            <span className="sr-only"> e mais {plural(others, "som", "sons")}</span>
          </span>
        )}
      </button>
      <button
        type="button"
        className="inline-flex flex-none items-center gap-2 py-0 px-3 [font:600_var(--text-sm)/1_var(--font-sans)] text-text bg-raised border-0 border-l border-solid border-line-strong rounded-r-md cursor-pointer hover:bg-hover-raised focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-2px] [&_svg]:size-4"
        title="Parar tudo (K)"
        onClick={onStop}
      >
        <IconPlayerStopFilled aria-hidden="true" />
        Parar tudo
      </button>
    </div>
  );
}
