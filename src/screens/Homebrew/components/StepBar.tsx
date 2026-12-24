interface StepBarProps {
  current: number;
  count: number;
}

export function StepBar({ current, count }: StepBarProps) {
  return (
    <div className="grid grid-flow-col auto-cols-fr gap-1.5" data-step-bar="" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <span
          key={index}
          className="h-1.5 rounded-full bg-line-strong data-done:bg-brand [transition:background-color_var(--duration-state)_var(--ease-out)]"
          data-done={index < current || undefined}
        />
      ))}
    </div>
  );
}
