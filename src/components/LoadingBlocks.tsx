const SHAPES = {
  cards: {
    list: "grid grid-cols-[repeat(auto-fill,minmax(min(100%,220px),1fr))] gap-4",
    block: "h-56 rounded-lg bg-raised",
  },
  rows: { list: "grid gap-2", block: "h-14 rounded-md bg-raised" },
};

interface LoadingBlocksProps {
  label: string;
  shape?: keyof typeof SHAPES;
  count?: number;
}

export function LoadingBlocks({ label, shape = "rows", count = 6 }: LoadingBlocksProps) {
  const { list, block } = SHAPES[shape];
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div className={list} aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className={block} />
        ))}
      </div>
    </div>
  );
}
