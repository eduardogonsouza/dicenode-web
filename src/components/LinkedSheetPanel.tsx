import { IconId } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { BarMeters, TypedConditions } from "@/components/BlockPieces";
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
import { PanelTitle } from "@/components/PanelText";

interface LinkedSheetViewProps {
  characterId: string;
  links: SheetLinks;
  shownName?: string;
  image?: string | null;
  damage?: ReactNode;
}

const SHOWN_NUMBERS = 3;
const SYNC_NOTE = "O que você mudar aqui também muda na ficha.";

function sheetFacts(sheet: LinkedSheet, links: SheetLinks): DrawerFact[] {
  if (sheet.kind === "blocks") {
    return [
      ...(sheet.player ? [{ label: "Jogador", value: sheet.player }] : []),
      ...sheet.data.numbers
        .slice(0, SHOWN_NUMBERS)
        .map(({ name, value }) => ({ label: name, value: `${value}` })),
    ];
  }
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
  const band = (
    <PanelBand
      name={sheet.name}
      showName={sheet.name !== shownName}
      image={image}
      facts={sheetFacts(sheet, links)}
      note={SYNC_NOTE}
    />
  );
  if (sheet.kind === "blocks") {
    return (
      <>
        {band}
        {sheet.data.bars.length > 0 && (
          <section className="grid gap-1 mt-2.5" aria-label="Barras">
            <PanelTitle>Barras</PanelTitle>
            <BarMeters data={sheet.data} onBars={push} />
          </section>
        )}
        {damage}
        <section className="grid gap-1 mt-2.5" aria-label="Condições">
          <PanelTitle>Condições</PanelTitle>
          <TypedConditions
            conditions={sheet.data.conditions}
            onAdd={(name) => push({ addConditions: [name] })}
            onRemove={(name) => push({ removeConditions: [name] })}
          />
        </section>
      </>
    );
  }
  const vitals = shownVitals(sheet.data);
  const pointsTitle = `Pontos (${vitalNames(vitals)})`;
  return (
    <>
      {band}
      <section className="grid gap-1 mt-2.5" aria-label={pointsTitle}>
        <PanelTitle>{pointsTitle}</PanelTitle>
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
      <section className="grid gap-1 mt-2.5" aria-label="Condições">
        <PanelTitle>Condições</PanelTitle>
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
      <div className="grid gap-1">
        <LinkedSheetView
          characterId={characterId}
          links={links}
          shownName={sheetById(links.sheets, characterId)?.name}
        />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 mt-2.5">
          <OpenSheetLink characterId={characterId} />
        </div>
      </div>
    </Card>
  );
}
