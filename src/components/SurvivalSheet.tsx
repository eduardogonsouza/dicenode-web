import {
  IconBackpack,
  IconDice5,
  IconHeartHandshake,
  IconMenu2,
  IconNotes,
  IconSword,
} from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { NotesCard, TypedConditionsCard } from "@/components/BlockCards";
import { Card } from "@/components/Card";
import { SheetBookPick } from "@/components/SheetBookPick";
import { PointsStrip, SectionBar } from "@/components/SheetBarParts";
import { SheetFrame } from "@/components/SheetFrame";
import {
  BondsCard,
  NamesCard,
  SuppliesCard,
  SurvivalStatus,
  WeaponsCard,
} from "@/components/SurvivalCards";
import { GearCard, TalentsCard } from "@/components/SurvivalLists";
import { RollOutcome, SurvivalSkills } from "@/components/SurvivalPieces";
import { SurvivalPrint } from "@/components/SurvivalPrint";
import { textButtonClass } from "@/components/TextButton";
import { useMediaQuery } from "@/hooks/browser";
import { useSheetRoll } from "@/hooks/characters/rolls";
import type { SurvivalSheetSession } from "@/hooks/characters/useBlockSheet";
import { useSurvivalRoll } from "@/hooks/characters/useSurvivalRoll";
import { useShellMenu } from "@/hooks/shellMenu";
import { SURVIVAL_LICENSE_PATH } from "@/utils/legal/links";
import { barValues } from "@/utils/systems/blockSheet";
import { CONDITION_KINDS } from "@/utils/systems/received";
import { labelOf } from "@/utils/systems/survival/rules";

interface SurvivalSheetProps {
  sheet: SurvivalSheetSession;
  onReload: () => void;
  renaming?: boolean;
  onRenamed?: () => void;
  back?: ReactNode;
  actions?: ReactNode;
}

type Section = "pericias" | "combate" | "lacos" | "suprimentos" | "anotacoes";

const shortTab = (label: string) => (label.length > 10 ? `${label.slice(0, 8).trim()}…` : label);

const WEAPON_KINDS = ["weapon"];
const TALENT_KINDS = ["feat", "background", "class", "trail"];
const GEAR_KINDS = ["item", "upgrade"];

const MENU = { value: "menu", label: "Menu", icon: IconMenu2 } as const;

export function SurvivalSheet({
  sheet,
  onReload,
  renaming = false,
  onRenamed = () => undefined,
  back,
  actions,
}: SurvivalSheetProps) {
  const { record, data, setData, changeBars, header, state } = sheet;
  const rolling = useSheetRoll(record.id, state !== "readonly");
  const rolls = useSurvivalRoll(sheet, rolling);
  const narrow = useMediaQuery("(max-width: 760px)");
  const openMenu = useShellMenu();
  const [section, setSection] = useState<Section>("pericias");
  const pick = (next: Section | "menu") => {
    if (next === "menu") {
      openMenu?.();
      return;
    }
    setSection(next);
    window.scrollTo({ top: 0 });
  };
  const sections = [
    { value: "pericias", label: "Perícias", icon: IconDice5 },
    { value: "combate", label: "Combate", icon: IconSword },
    { value: "lacos", label: shortTab(labelOf(data, "lacos")), icon: IconHeartHandshake },
    { value: "suprimentos", label: "Itens", icon: IconBackpack },
    { value: "anotacoes", label: "Notas", icon: IconNotes },
  ] as const;
  const card = { data, rolls, onChange: setData };
  const status = <SurvivalStatus {...card} onBars={changeBars} />;
  const skills = (
    <Card label="Perícias">
      <SurvivalSkills data={data} rolls={rolls} onChange={setData} />
    </Card>
  );
  const weapons = (
    <WeaponsCard
      {...card}
      book={<SheetBookPick sheet={sheet} kinds={WEAPON_KINDS} noun="arma" />}
    />
  );
  const talents = (
    <TalentsCard
      data={data}
      book={<SheetBookPick sheet={sheet} kinds={TALENT_KINDS} noun="talento" />}
      onChange={setData}
    />
  );
  const gear = (
    <GearCard
      data={data}
      book={<SheetBookPick sheet={sheet} kinds={GEAR_KINDS} noun="equipamento" />}
      onChange={setData}
    />
  );
  const conditions = (
    <TypedConditionsCard
      record={record}
      conditions={data.conditions}
      book={<SheetBookPick small sheet={sheet} kinds={CONDITION_KINDS} noun="condição" />}
      onBars={changeBars}
    />
  );
  const notes = <NotesCard data={data} onChange={setData} />;
  const license = (
    <p className="col-span-full m-0 [font:400_var(--text-sm)/1.4_var(--font-sans)] text-muted">
      <Link to={SURVIVAL_LICENSE_PATH} target="_blank" className={textButtonClass()}>
        Regras abertas e licença do sistema
      </Link>
    </p>
  );
  const parts = narrow ? (
    <div className="grid gap-[18px] min-w-0">
      {section === "pericias" && (
        <>
          {status}
          {skills}
          {talents}
        </>
      )}
      {section === "combate" && (
        <>
          {weapons}
          {conditions}
        </>
      )}
      {section === "lacos" && <BondsCard {...card} />}
      {section === "suprimentos" && (
        <>
          {gear}
          <SuppliesCard {...card} />
        </>
      )}
      {section === "anotacoes" && notes}
      {license}
    </div>
  ) : (
    <>
      <div className="grid gap-[18px] min-w-0">
        {status}
        {conditions}
      </div>
      <div className="grid grid-cols-1 items-start gap-[18px] min-w-0 @min-[1001px]/sheet:grid-cols-2 [&>:first-child]:col-span-full">
        {skills}
        {talents}
        {weapons}
        <BondsCard {...card} />
        {gear}
        <SuppliesCard {...card} />
        {notes}
      </div>
      {license}
    </>
  );
  return (
    <SheetFrame
      sheet={sheet}
      rolling={rolling}
      tokenData={data}
      narrow={narrow}
      fact={{ label: "Sistema", value: "Sobrevivência Zumbi" }}
      back={back}
      actions={actions}
      riskName={labelOf(data, "tensao")}
      outcome={<RollOutcome data={data} rolls={rolls} />}
      print={(campaign) => (
        <SurvivalPrint name={header.name} player={header.player} campaign={campaign} data={data} />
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
            items={openMenu ? [...sections, MENU] : sections}
            section={section}
            onPick={pick}
          />
        </>
      }
    >
      {renaming ? (
        <div className="col-span-full min-w-0">
          <NamesCard data={data} onChange={setData} onClose={onRenamed} />
        </div>
      ) : (
        parts
      )}
    </SheetFrame>
  );
}
