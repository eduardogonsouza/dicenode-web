import type { GameSystem } from "@/utils/systems/systems";

interface SystemCoverProps {
  system: GameSystem;
  summary?: boolean;
}

export function SystemCover({ system, summary = false }: SystemCoverProps) {
  return (
    <>
      <img
        src={system.cover}
        alt=""
        width={800}
        height={500}
        decoding="async"
        className="absolute inset-0 size-full object-cover"
      />
      <span className="absolute inset-0 bg-[linear-gradient(#00000026_30%,#000000e6_85%)] transition-colors duration-(--duration-state) ease-(--ease-out) group-hover/cover:bg-[#00000059]" />
      <span className="absolute inset-x-0 bottom-0 grid gap-1 p-3 text-left text-text">
        <span className="[font:700_var(--text-lg)/1.25_var(--font-sans)] text-balance">
          {system.name}
        </span>
        {summary && (
          <span className="[font:500_var(--text-md)/1.4_var(--font-sans)]">{system.summary}</span>
        )}
      </span>
    </>
  );
}
