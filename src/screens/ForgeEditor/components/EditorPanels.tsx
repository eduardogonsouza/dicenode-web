import { useState, type ReactNode } from "react";
import { Tabs } from "@base-ui/react/tabs";
import styles from "@/styles/forgeEditor.module.scss";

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
    <aside
      className={`${styles.forgeEditorDark} ${styles.forgeEditorPanels} max-md:bottom-[calc(var(--edge)+72px)]`}
      aria-label="Painéis"
    >
      <Tabs.Root
        className={styles.forgeEditorTabsRoot}
        value={tab}
        onValueChange={(value) => setTab(value as PanelTab)}
      >
        <Tabs.List className={styles.forgeEditorTabs}>
          {TABS.map(({ id, label }) => (
            <Tabs.Tab key={id} value={id} className={styles.forgeEditorTab}>
              {label}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        {TABS.map(({ id }) => (
          <Tabs.Panel key={id} value={id} className={styles.forgeEditorPanel}>
            {panels[id]}
          </Tabs.Panel>
        ))}
      </Tabs.Root>
    </aside>
  );
}
