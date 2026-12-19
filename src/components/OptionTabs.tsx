export function OptionTabs({
  items,
  index,
  choose,
}: {
  items: string[];
  index: number;
  choose: (i: number) => void;
}) {
  return (
    <div className="ux-tabs">
      {items.map((label, i) => (
        <button type="button" key={label} aria-pressed={index === i} onClick={() => choose(i)}>
          {label}
        </button>
      ))}
    </div>
  );
}
