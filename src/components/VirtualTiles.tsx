import { useVirtualizer } from "@tanstack/react-virtual";
import { Fragment, useRef, type ReactNode } from "react";
import styles from "@/styles/tabletop.module.scss";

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
    <div ref={scrollRef} className={styles.panelScroller}>
      <div className={styles.panelVirtual} style={{ height: virtualizer.getTotalSize() }}>
        {virtualizer.getVirtualItems().map((row) => (
          <div
            key={row.key}
            className={`${styles.panelVirtualRow} ${styles.panelTiles}`}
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
