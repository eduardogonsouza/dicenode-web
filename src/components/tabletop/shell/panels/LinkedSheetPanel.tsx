import { IconId } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { ConditionsEditor } from "@/components/characters/SheetConditions";
import { VitalMeter } from "@/components/characters/SheetVitals";
import { Notice } from "@/components/Notice";
import { PaperCard } from "@/components/PaperCard";
import { textButtonClass } from "@/components/TextButton";
import { defense } from "@/utils/characters/defenses";
import { shownVitals } from "@/utils/characters/sheet";
import { sheetById } from "@/utils/tabletop/model/linkedVitals";
import type { DrawerFact } from "@/utils/tabletop/shell/tokenDrawer";
import type { LinkedSheet, SheetLinks } from "@/types/editor";
import { PanelBand } from "./PanelBand";
import styles from "@/styles/tabletop.module.scss";

interface LinkedSheetViewProps {
  characterId: string;
  links: SheetLinks;
  shownName?: string;
  image?: string | null;
  damage?: ReactNode;
}

const SYNC_NOTE = "O que mudar aqui muda na ficha.";

function sheetFacts(sheet: LinkedSheet, links: SheetLinks): DrawerFact[] {
  const klass = links.catalog.findClass(sheet.data.klass?.id);
  return [
    ...(sheet.player ? [{ label: "Jogador", value: sheet.player }] : []),
    ...(klass ? [{ label: "Classe", value: klass.name }] : []),
    { label: "NEX", value: `${sheet.data.progression.nex}%` },
    { label: "Defesa", value: `${defense(sheet.data)}` },
  ];
}

export function OpenSheetLink({ characterId }: { characterId: string }) {
  return (
    <Link
      to={`/fichas/${characterId}`}
      target="_blank"
      rel="noreferrer"
      className={textButtonClass()}
    >
      <IconId aria-hidden="true" />
      Abrir a ficha completa
    </Link>
  );
}

export function LinkedSheetView({
  characterId,
  links,
  shownName,
  image,
  damage,
}: LinkedSheetViewProps) {
  const sheet = sheetById(links.sheets, characterId);
  if (!sheet) {
    return <Notice>Ficha indisponível</Notice>;
  }
  const push = links.vitals.push.bind(null, characterId);
  return (
    <>
      <PanelBand
        name={sheet.name}
        showName={sheet.name !== shownName}
        image={image}
        facts={sheetFacts(sheet, links)}
        note={SYNC_NOTE}
      />
      <section className={styles.panelSection} aria-label="Recursos">
        <h3 className={styles.panelSectionTitle}>Recursos</h3>
        {shownVitals(sheet.data).map((vital) => (
          <VitalMeter
            key={vital}
            vital={vital}
            data={sheet.data}
            limit={sheet.max?.[vital] ?? null}
            onVitals={push}
          />
        ))}
      </section>
      {damage}
      <section className={styles.panelSection} aria-label="Condições">
        <h3 className={styles.panelSectionTitle}>Condições</h3>
        <ConditionsEditor
          data={sheet.data}
          catalog={links.catalog}
          max={sheet.max}
          onVitals={push}
        />
      </section>
    </>
  );
}

export function SheetPeekPanel({ characterId, links }: LinkedSheetViewProps) {
  return (
    <PaperCard label="Ficha" title={sheetById(links.sheets, characterId)?.name}>
      <div className={styles.panelBody}>
        <LinkedSheetView
          characterId={characterId}
          links={links}
          shownName={sheetById(links.sheets, characterId)?.name}
        />
        <div className={`${styles.panelActions} ${styles.panelSection}`}>
          <OpenSheetLink characterId={characterId} />
        </div>
      </div>
    </PaperCard>
  );
}
