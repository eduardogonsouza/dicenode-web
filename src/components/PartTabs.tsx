import { Tabs } from "@base-ui/react/tabs";
import type { ReactNode } from "react";

interface PartTabsProps<T extends string> {
  parts: readonly { value: T; label: string }[];
  counts: Partial<Record<T, number>>;
  part: T;
  onPartChange: (part: T) => void;
  render: (part: T) => ReactNode;
}

export function PartTabs<T extends string>({
  parts,
  counts,
  part,
  onPartChange,
  render,
}: PartTabsProps<T>) {
  return (
    <Tabs.Root
      className="grid content-start min-w-0"
      value={part}
      onValueChange={(value) => onPartChange(value as T)}
    >
      <Tabs.List
        data-sheet-parts
        className="flex items-end gap-[3px] px-2 overflow-x-auto [scrollbar-width:none] in-data-sections:hidden"
        aria-label="Partes da ficha"
      >
        {parts.map((entry) => (
          <Tabs.Tab
            key={entry.value}
            value={entry.value}
            className="inline-flex flex-none items-baseline gap-1.5 pt-[9px] px-2.5 pb-2 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-text bg-surface border border-line-strong border-b-0 rounded-t-md [transition:color_var(--duration-state)_var(--ease-out),background-color_var(--duration-state)_var(--ease-out)] not-aria-selected:hover:bg-hover aria-selected:bg-brand-soft aria-selected:border-brand focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
          >
            {entry.label}
            {(counts[entry.value] ?? 0) > 0 && (
              <span className="[font:400_var(--text-xs)/1_var(--font-stencil)] tracking-normal">
                {counts[entry.value]}
              </span>
            )}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {parts.map((entry) => (
        <Tabs.Panel
          key={entry.value}
          value={entry.value}
          className="not-[[hidden]]:grid gap-[18px] min-w-0 focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
        >
          {render(entry.value)}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}
