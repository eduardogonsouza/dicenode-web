import {
  IconBolt,
  IconMicrophone,
  IconMusic,
  IconSpeakerphone,
  IconWind,
  type TablerIcon,
} from "@tabler/icons-react";
import type { ComponentProps, ReactNode } from "react";
import type { SoundKind } from "@/utils/sound/kinds";

export const SOUND_ICONS: Record<SoundKind, TablerIcon> = {
  music: IconMusic,
  ambient: IconWind,
  sfx: IconBolt,
  voice: IconMicrophone,
  narration: IconSpeakerphone,
};

export const percent = (value: number) => `${Math.round(value * 100)}%`;

export function clockTime(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

export function Equalizer() {
  return (
    <span
      className="flex flex-none items-end gap-[3px] h-4 *:w-[3px] *:h-full *:origin-bottom *:bg-brand-ink *:animate-equalizer"
      aria-hidden="true"
    >
      <i />
      <i className="[animation-delay:-0.4s]" />
      <i className="[animation-delay:-0.2s]" />
    </span>
  );
}

export function SoundGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-3 pt-3.5 border-t border-line" aria-label={title}>
      <h3 className="m-0 [font:700_var(--text-lg)/1.2_var(--font-sans)]">{title}</h3>
      {children}
    </section>
  );
}

export function SoundRowButton(props: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className="grid flex-none place-items-center w-9 pointer-coarse:w-11 min-h-11 p-0 text-muted bg-transparent border-0 rounded-md cursor-pointer hover:text-text hover:bg-hover aria-pressed:text-brand-ink aria-expanded:text-brand-ink focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-[-2px] [&_svg]:size-[18px] aria-expanded:[&_svg]:rotate-180"
      {...props}
    />
  );
}
