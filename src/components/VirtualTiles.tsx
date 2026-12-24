import { useVirtualizer } from "@tanstack/react-virtual";
import { Fragment, useRef, type ReactNode } from "react";

interface VirtualTilesProps<T> {
  items: readonly T[];
  columns: number;
  rowHeight: number;
  itemKey: (item: T) => string;
  children: (item: T) => ReactNode;
}

export function VirtualTiles<T>({
  items,
  columns,
  rowHeight,
  itemKey,
  children,
}: VirtualTilesProps<T>) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: Math.ceil(items.length / columns),
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    overscan: 3,
  });

  return (
    <div
      ref={scrollRef}
      data-scroller
      className="max-h-[340px] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:var(--line-strong)_transparent] in-data-token-list:flex-auto in-data-token-list:min-h-0 in-data-token-list:max-h-none"
    >
      <div className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
        {virtualizer.getVirtualItems().map((row) => (
          <div
            key={row.key}
            className="absolute top-0 left-0 w-full grid gap-1.5 pb-1.5"
            style={{
              transform: `translateY(${row.start}px)`,
              height: rowHeight,
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            }}
          >
            {items.slice(row.index * columns, (row.index + 1) * columns).map((item) => (
              <Fragment key={itemKey(item)}>{children(item)}</Fragment>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
