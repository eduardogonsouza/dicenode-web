import { IconId } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { ConditionsEditor } from "@/components/SheetConditions";
import { VitalMeter } from "@/screens/Players/components/SheetVitals";
import { Notice } from "@/components/Notice";
import { Card } from "@/components/Card";
import { textButtonClass } from "@/components/TextButton";
import { defense } from "@/utils/characters/defenses";
import { shownVitals, vitalNames } from "@/utils/characters/sheet";
import { sheetById } from "@/utils/tabletop/model/linkedVitals";
import type { DrawerFact } from "@/utils/tabletop/shell/tokenDrawer";
import type { LinkedSheet, SheetLinks } from "@/types/editor";
import { PanelBand } from "./PanelBand";
import {
  PANEL_ACTIONS,
  PANEL_BODY,
  PANEL_SECTION,
  PANEL_SECTION_TITLE,
} from "@/components/panelClasses";

interface LinkedSheetViewProps {
  characterId: string;
  links: SheetLinks;
  shownName?: string;
  image?: string | null;
  damage?: ReactNode;
}

const ACTIONS_SECTION_CLASS = `${PANEL_ACTIONS} mt-2.5`;

const SYNC_NOTE = "O que você mudar aqui também muda na ficha.";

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
    return <Notice>Não foi possível abrir esta ficha.</Notice>;
  }
  const push = links.vitals.push.bind(null, characterId);
  const vitals = shownVitals(sheet.data);
  const pointsTitle = `Pontos (${vitalNames(vitals)})`;
  return (
    <>
      <PanelBand
        name={sheet.name}
        showName={sheet.name !== shownName}
        image={image}
        facts={sheetFacts(sheet, links)}
        note={SYNC_NOTE}
      />
      <section className={PANEL_SECTION} aria-label={pointsTitle}>
        <h3 className={PANEL_SECTION_TITLE}>{pointsTitle}</h3>
        {vitals.map((vital) => (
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
      <section className={PANEL_SECTION} aria-label="Condições">
        <h3 className={PANEL_SECTION_TITLE}>Condições</h3>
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
    <Card label="Ficha" title={sheetById(links.sheets, characterId)?.name}>
      <div className={PANEL_BODY}>
        <LinkedSheetView
          characterId={characterId}
          links={links}
          shownName={sheetById(links.sheets, characterId)?.name}
        />
        <div className={ACTIONS_SECTION_CLASS}>
          <OpenSheetLink characterId={characterId} />
        </div>
      </div>
    </Card>
  );
}
