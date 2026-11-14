import { IconBolt, IconPentagram, IconPlus, IconShield, IconSword } from "@tabler/icons-react";
import { Button } from "@/components/Button";
import type { HomebrewKind } from "@/types/homebrew";
import sheet from "@/components/components.module.scss";
import styles from "./catalog.module.scss";

const SHORTCUTS = [
  { kind: "weapon", label: "Arma", icon: IconSword },
  { kind: "item", label: "Item", icon: IconShield },
  { kind: "power", label: "Poder", icon: IconBolt },
  { kind: "ritual", label: "Ritual", icon: IconPentagram },
] as const;

interface HomebrewEmptyProps {
  master: boolean;
  onCreate: (kind: HomebrewKind) => void;
}

export function HomebrewEmpty({ master, onCreate }: HomebrewEmptyProps) {
  return (
    <section
      className={`${sheet.sheetPaper} ${styles.catalogHomebrewEmpty}`}
      aria-label="Nenhum homebrew ainda"
    >
      <h2 className={styles.catalogHomebrewEmptyTitle}>Nenhum homebrew ainda</h2>
      <p className={styles.catalogHomebrewEmptyText}>
        {master
          ? "Armas, itens, poderes e rituais que só existem nesta campanha. Os agentes daqui pegam pelas gavetas da ficha."
          : "Quando o mestre criar, aparece aqui e nas gavetas da sua ficha."}
      </p>
      {master && (
        <>
          <Button tone="ink" onClick={() => onCreate("weapon")}>
            <IconPlus aria-hidden="true" />
            Criar homebrew
          </Button>
          <div className={styles.catalogHomebrewShortcuts}>
            {SHORTCUTS.map(({ kind, label, icon: Icon }) => (
              <Button key={kind} tone="outline" onClick={() => onCreate(kind)}>
                <Icon aria-hidden="true" />
                {label}
              </Button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
