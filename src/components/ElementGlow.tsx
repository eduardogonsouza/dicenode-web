export function ElementGlow() {
  return (
    <span
      className="absolute inset-0 rounded-[inherit] pointer-events-none shadow-[inset_0_0_32px_color-mix(in_oklab,var(--element)_30%,transparent)]"
      aria-hidden="true"
    />
  );
}
