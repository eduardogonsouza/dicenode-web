import { useState, type ReactNode } from "react";
import { Tabs } from "@base-ui/react/tabs";
import { FORGE_EDITOR_DARK } from "@/components/forgeEditorClasses";

const FORGE_EDITOR_PANELS =
  "absolute z-4 top-[calc(var(--bar)_+_var(--edge))] right-[var(--edge)] bottom-[calc(var(--edge)_+_34px)] flex flex-col w-[var(--panel)] min-h-0 max-md:bottom-[calc(var(--edge)+72px)]";

const FORGE_EDITOR_TABS_ROOT = "flex flex-1 flex-col min-h-0";

const FORGE_EDITOR_TABS = "flex flex-none [border-bottom:1px_solid_var(--line)]";

const FORGE_EDITOR_TAB = [
  "flex-auto min-w-0 h-10 py-0 px-1.5 text-muted cursor-pointer [font:600_var(--text-sm)/1_var(--font-sans)] whitespace-nowrap",
  "[border-bottom:2px_solid_transparent] hover:not-data-active:text-text data-active:text-text",
  "data-active:[border-bottom-color:var(--brand)] focus-visible:[outline:2px_solid_var(--brand)]",
  "focus-visible:[outline-offset:-2px]",
].join(" ");

const FORGE_EDITOR_PANEL = "flex-1 min-h-0 overflow-y-auto p-3 [outline:none]";

export type PanelTab = "layers" | "props" | "adjust" | "history";

const TABS: readonly { id: PanelTab; label: string }[] = [
  { id: "layers", label: "Camadas" },
  { id: "props", label: "Propriedades" },
  { id: "adjust", label: "Ajustes" },
  { id: "history", label: "Histórico" },
];

export function EditorPanels({ panels }: { panels: Record<PanelTab, ReactNode> }) {
  const [tab, setTab] = useState<PanelTab>("layers");
  return (
    <aside className={`${FORGE_EDITOR_DARK} ${FORGE_EDITOR_PANELS}`} aria-label="Painéis">
      <Tabs.Root
        className={FORGE_EDITOR_TABS_ROOT}
        value={tab}
        onValueChange={(value) => setTab(value as PanelTab)}
      >
        <Tabs.List className={FORGE_EDITOR_TABS}>
          {TABS.map(({ id, label }) => (
            <Tabs.Tab key={id} value={id} className={FORGE_EDITOR_TAB}>
              {label}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        {TABS.map(({ id }) => (
          <Tabs.Panel key={id} value={id} className={FORGE_EDITOR_PANEL}>
            {panels[id]}
          </Tabs.Panel>
        ))}
      </Tabs.Root>
    </aside>
  );
}
