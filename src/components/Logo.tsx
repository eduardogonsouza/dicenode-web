interface LogoMarkProps {
  className?: string;
  compact?: boolean;
}

interface LogoProps {
  tone?: "desk" | "paper";
  className?: string;
}

export function LogoRing({ compact = false }: { compact?: boolean }) {
  return (
    <>
      <circle cx="32" cy="32" r={compact ? 28 : 28.5} strokeWidth={compact ? 4 : 3} />
      {!compact && <circle cx="32" cy="32" r="23" strokeWidth="1.5" strokeDasharray="2.2 2.6" />}
    </>
  );
}

export function LogoDie({ compact = false, face = true }: { compact?: boolean; face?: boolean }) {
  return (
    <>
      <path
        d="M32 14 L47.6 23 L47.6 41 L32 50 L16.4 41 L16.4 23 Z"
        strokeWidth={compact ? 3.6 : 2.6}
      />
      {face && <path d="M32 23.5 L40.5 38.5 L23.5 38.5 Z" strokeWidth={compact ? 3.4 : 2.6} />}
    </>
  );
}

export function LogoMark({ className, compact = false }: LogoMarkProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
    >
      <LogoRing compact={compact} />
      <LogoDie compact={compact} />
    </svg>
  );
}

export function Logo({ tone = "desk", className }: LogoProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-[0.45em] [font:800_var(--logo-size,var(--text-lg))/1_var(--font-sans)] tracking-[0.02em] text-text",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      data-tone={tone}
    >
      <LogoMark className="flex-none size-[1.75em]" />
      <span>
        Dice<span>Node</span>
      </span>
    </span>
  );
}
