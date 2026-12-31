import type { GameSystem } from "@/utils/systems/systems";

interface SystemCoverProps {
  system: GameSystem;
}

export function SystemCover({ system }: SystemCoverProps) {
  return (
    <>
      <img
        src={system.cover}
        alt=""
        width={720}
        height={960}
        decoding="async"
        className="absolute inset-0 size-full object-cover object-top [transition:filter_var(--duration-state)_var(--ease-out),scale_var(--duration-moment)_var(--ease-out)] group-hover/cover:brightness-[.78] motion-safe:group-hover/cover:scale-[1.02]"
      />
      <span className="absolute inset-0 bg-[linear-gradient(#0000_60%,#000000b3_80%,#000000e6)]" />
      <span className="absolute inset-x-0 bottom-0 grid gap-0.5 p-4 max-md:p-3 text-left text-text">
        <span className="[font:700_var(--text-nav-title-sm)/1.2_var(--font-sans)] max-md:text-[length:var(--text-lg)] max-md:tracking-[-0.02em] text-balance">
          {system.name}
        </span>
        <span className="[font:600_var(--text-lg)/1.45_var(--font-sans)] max-md:text-[length:var(--text-sm)] max-md:leading-[1.3]">
          {system.pitch}
        </span>
      </span>
    </>
  );
}
