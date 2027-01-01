import {
  IconBackpack,
  IconDots,
  IconListCheck,
  IconNotes,
  IconPentagon,
  IconSparkles,
  IconSwords,
  IconUser,
  IconWand,
} from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { NotesCard, TypedConditionsCard } from "@/components/BlockCards";
import {
  FactsStrip,
  FantasyAttacks,
  FantasyStatus,
  PersonCard,
  RestCard,
} from "@/components/FantasyCards";
import { FantasyDefensesCard } from "@/components/FantasyDefenses";
import { FeaturesCard, ItemsCard, SpellcastingCard } from "@/components/FantasyLists";
import { SpellsCard } from "@/components/FantasySpells";
import { AbilitiesBoxes, FantasySkills, StancePick } from "@/components/FantasyPieces";
import { FantasyPrint } from "@/components/FantasyPrint";
import { MoreParts } from "@/components/MoreParts";
import { PartTabs } from "@/components/PartTabs";
import { SheetBookPick } from "@/components/SheetBookPick";
import { PointsStrip, SectionBar } from "@/components/SheetBarParts";
import { SheetFrame } from "@/components/SheetFrame";
import { Stepper } from "@/components/Stepper";
import { useMediaQuery } from "@/hooks/browser";
import { useSheetRoll } from "@/hooks/characters/rolls";
import type { FantasySheetSession } from "@/hooks/characters/useBlockSheet";
import { useFantasyPlay } from "@/hooks/characters/useFantasyPlay";
import { barValues } from "@/utils/systems/blockSheet";
import { SHEET_CONDITIONS } from "@/utils/systems/fantasy/conditions";
import { MAX_LEVEL } from "@/utils/systems/fantasy/schema";
import { FANTASY_SYSTEM, systemOf } from "@/utils/systems/systems";
import { bookChanges, entryScope } from "@/utils/systems/fantasy/book";
import { CONDITION_KINDS } from "@/utils/systems/received";

interface FantasySheetProps {
  sheet: FantasySheetSession;
  onReload: () => void;
  back?: ReactNode;
  actions?: ReactNode;
}

const PARTS = [
  { value: "combate", label: "Combate", icon: IconSwords },
  { value: "magias", label: "Magias", icon: IconWand },
  { value: "itens", label: "Itens", icon: IconBackpack },
  { value: "caracteristicas", label: "Características", icon: IconSparkles },
  { value: "anotacoes", label: "Anotações", icon: IconNotes },
] as const;

const WEAPON_KINDS = ["weapon"];
const SPELL_KINDS = ["spell"];
const ITEM_KINDS = ["item", "upgrade"];
const FEATURE_KINDS = ["feat", "subclass"];

const PERSON = { value: "personagem", label: "Personagem", icon: IconUser } as const;

type Part = (typeof PARTS)[number]["value"];
type Section = Part | "status" | "pericias" | "mais";

const BAR = [
  { value: "status", label: "Status", icon: IconPentagon },
  { value: "pericias", label: "Perícias", icon: IconListCheck },
  ...PARTS.slice(0, 3),
  { value: "mais", label: "Mais", icon: IconDots },
] as const;

const ROLLING: ReadonlySet<Section> = new Set(["status", "pericias", "combate", "magias"]);

export function FantasySheet({ sheet, onReload, back, actions }: FantasySheetProps) {
  const { record, data, setData, changeBars, header, state, locked } = sheet;
  const rolling = useSheetRoll(record.id, state !== "readonly");
  const play = useFantasyPlay(sheet, rolling);
  const narrow = useMediaQuery("(max-width: 760px)");
  const [part, setPart] = useState<Part>("combate");
  const [section, setSection] = useState<Section>("status");
  const card = { data, play, onChange: setData };
  const setLevel = (level: number) => setData((current) => ({ ...current, level }));
  const status = <FantasyStatus {...card} />;
  const facts = <FactsStrip {...card} />;
  const abilities = <AbilitiesBoxes {...card} />;
  const skills = <FantasySkills {...card} />;
  const rest = <RestCard {...card} />;
  const defenses = <FantasyDefensesCard data={data} onChange={setData} />;
  const person = (
    <PersonCard
      data={data}
      bookOf={(kind, noun) => (
        <SheetBookPick small sheet={sheet} kinds={[kind]} noun={noun} changesOf={bookChanges} />
      )}
      onChange={setData}
    />
  );
  const stance = <StancePick play={play} />;
  const conditions = (
    <TypedConditionsCard
      record={record}
      conditions={data.conditions}
      known={SHEET_CONDITIONS}
      book={<SheetBookPick small sheet={sheet} kinds={CONDITION_KINDS} noun="condição" />}
      onBars={changeBars}
    />
  );
  const content = (value: Part) => {
    switch (value) {
      case "combate":
        return (
          <>
            <FantasyAttacks
              {...card}
              book={<SheetBookPick sheet={sheet} kinds={WEAPON_KINDS} noun="arma" />}
            />
            {narrow && rest}
            {narrow && conditions}
            {narrow && defenses}
          </>
        );
      case "magias":
        return (
          <>
            <SpellcastingCard {...card} />
            <SpellsCard
              {...card}
              book={
                <SheetBookPick
                  keepOpen
                  sheet={sheet}
                  kinds={SPELL_KINDS}
                  noun="magia"
                  scopeOf={(entries) => entryScope(data, entries)}
                />
              }
            />
          </>
        );
      case "itens":
        return (
          <ItemsCard
            {...card}
            book={<SheetBookPick sheet={sheet} kinds={ITEM_KINDS} noun="item" />}
          />
        );
      case "caracteristicas":
        return (
          <FeaturesCard
            {...card}
            book={
              <SheetBookPick
                sheet={sheet}
                kinds={FEATURE_KINDS}
                noun="talento"
                changesOf={bookChanges}
              />
            }
          />
        );
      case "anotacoes":
        return <NotesCard data={data} onChange={setData} />;
    }
  };
  return (
    <SheetFrame
      sheet={sheet}
      rolling={rolling}
      tokenData={data}
      narrow={narrow}
      fact={{ label: "Sistema", value: systemOf(FANTASY_SYSTEM)?.name ?? "" }}
      back={back}
      actions={actions}
      subtitle={<p>{[data.klass, data.species].filter(Boolean).join(" · ") || "sem classe"}</p>}
      middle={
        <div className="flex items-center gap-2 not-in-data-sections:max-[601px]:col-span-full in-data-sections:[grid-area:nex] in-data-sections:justify-self-start in-data-sections:gap-1.5">
          <span className="[font:600_var(--text-xs)/1_var(--font-sans)]">Nível</span>
          <Stepper
            label="o nível"
            canLower={!locked && data.level > 1}
            canRaise={!locked && data.level < MAX_LEVEL}
            onLower={() => setLevel(data.level - 1)}
            onRaise={() => setLevel(data.level + 1)}
          >
            <span className="min-w-14 [font:400_var(--text-nex)/1_var(--font-stencil)] text-center not-in-data-sections:max-[601px]:text-[length:var(--text-agent)] in-data-sections:min-w-9 in-data-sections:text-[length:var(--text-vital)]">
              {data.level}
            </span>
          </Stepper>
        </div>
      }
      print={(campaign) => (
        <FantasyPrint name={header.name} player={header.player} campaign={campaign} data={data} />
      )}
      onToss={rolling.toss}
      onTokenData={(patch) => setData((current) => ({ ...current, ...patch }))}
      onReload={onReload}
      footer={
        <>
          <PointsStrip
            points={barValues(data).map(({ id, name, current, max }) => ({
              id,
              label: name,
              name,
              current,
              max,
            }))}
          />
          <SectionBar
            items={BAR}
            section={section}
            onPick={(next) => {
              setSection(next);
              window.scrollTo({ top: 0 });
            }}
          />
        </>
      }
    >
      {narrow ? (
        <div className="grid gap-[18px] min-w-0">
          {ROLLING.has(section) && stance}
          {section === "status" && (
            <>
              {status}
              {facts}
              {abilities}
            </>
          )}
          {section === "pericias" && skills}
          {section === "mais" && (
            <MoreParts
              parts={[...PARTS.slice(3), PERSON]}
              render={(value) => (value === "personagem" ? person : content(value))}
            />
          )}
          {section !== "status" && section !== "pericias" && section !== "mais" && content(section)}
        </div>
      ) : (
        <>
          <div className="grid gap-[18px] min-w-0">
            {status}
            {rest}
            {conditions}
            {defenses}
            {person}
          </div>
          <div className="grid grid-cols-1 items-start gap-[18px] min-w-0 @min-[1151px]/sheet:grid-cols-[340px_minmax(0,1fr)] @min-[1151px]/sheet:[&>:nth-child(-n+3)]:col-span-full">
            {facts}
            {stance}
            {abilities}
            {skills}
            <PartTabs
              parts={PARTS}
              counts={{
                combate: data.attacks.length,
                magias: data.spells.length,
                itens: data.items.length,
                caracteristicas: data.features.length,
              }}
              part={part}
              onPartChange={setPart}
              render={content}
            />
          </div>
        </>
      )}
    </SheetFrame>
  );
}
