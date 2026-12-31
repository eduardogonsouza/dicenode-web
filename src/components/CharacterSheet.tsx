import { IconSchool } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { useMomentBonus, useSheetRoll } from "@/hooks/characters/rolls";
import { MomentBonus } from "./MomentBonus";
import { MAX_NEX, MIN_NEX } from "@/utils/characters/normalize";
import { patente, setClass, setNex } from "@/utils/characters/sheet";
import { effortKey, effortUnit, type ResourceUse } from "@/utils/characters/spending";
import { applyVitalsDiff } from "@/utils/characters/vitalsDiff";
import { boostNote, withBoost, withBoostsFrom } from "@/utils/characters/weaponBoost";
import { undoDiff } from "@/utils/tabletop/model/linkedVitals";
import { toastUndo } from "@/components/Toaster";
import { Button } from "@/components/Button";
import { ClassPicker } from "./SheetPickers";
import { AttributesCard, SkillsCard } from "./SheetCards";
import { ConditionsCard } from "./SheetConditions";
import { DefensesCard } from "./SheetDefenses";
import { VitalsCard } from "@/screens/Players/components/SheetVitals";
import { SheetBar, SheetMore, VitalStrip, type SheetSection } from "./SheetBar";
import { isPart, SheetTabs, type Part } from "./SheetTabs";
import type { CharacterSheetSession } from "@/hooks/characters/useCharacterSheet";
import { Stepper } from "@/components/Stepper";
import { useMediaQuery } from "@/hooks/browser";
import { PrintSheet } from "./PrintSheet";
import { SheetFrame } from "./SheetFrame";
const NEX_STEP = 5;
interface CharacterSheetProps {
  sheet: CharacterSheetSession;
  onReload: () => void;
  back?: ReactNode;
  actions?: ReactNode;
}
export function CharacterSheet({ sheet, onReload, back, actions }: CharacterSheetProps) {
  const { record, catalog, data, setData, changeVitals, header, state, locked, max } = sheet;
  const rank = patente(data, catalog);
  const role = [data.klass?.label, data.origin?.label].filter(Boolean).join(" · ");
  const recorded = state !== "readonly";
  const rolling = useSheetRoll(record.id, recorded);
  const { bonus, setBonus, toss, strike } = useMomentBonus(rolling);
  const narrow = useMediaQuery("(max-width: 760px)");
  const [choosingClass, setChoosingClass] = useState(false);
  const [part, setPart] = useState<Part>("combate");
  const [section, setSection] = useState<SheetSection>("status");
  const pickSection = (next: SheetSection) => {
    setSection(next);
    if (isPart(next)) setPart(next);
    window.scrollTo({
      top: 0,
    });
  };
  const spend = ({ title, cost, bonus: gained, roll: request, note, target }: ResourceUse) => {
    const diff = cost > 0 ? { [effortKey(data)]: -cost } : {};
    const undo = undoDiff(data, applyVitalsDiff(data, diff));
    changeVitals(diff);
    if (target) setData((current) => withBoost(current, target));
    if (request) toss(request);
    if (gained > 0) setBonus((current) => current + gained);
    const summary = [
      cost > 0 && `−${cost} ${effortUnit(data)}`,
      target && boostNote(target, data.attacks),
      note,
    ]
      .filter(Boolean)
      .join(". ");
    toastUndo(`${title}: ${summary}.`, () => {
      changeVitals(undo);
      if (target) {
        setData((current) => withBoostsFrom(current, target.attackIds, data.attacks));
      }
      setBonus((current) => (current >= gained ? current - gained : current));
    });
  };
  const attributes = (
    <AttributesCard data={data} catalog={catalog} onChange={setData} onRoll={toss} tip={!locked} />
  );
  const vitals = (
    <VitalsCard
      data={data}
      catalog={catalog}
      max={max}
      onChange={setData}
      onVitals={changeVitals}
      picksResource={!sheet.resource}
    />
  );
  const conditions = (
    <ConditionsCard data={data} catalog={catalog} max={max} onVitals={changeVitals} />
  );
  const defenses = <DefensesCard data={data} catalog={catalog} onChange={setData} />;
  const momentBonus = !locked && <MomentBonus value={bonus} onChange={setBonus} />;
  const skills = (
    <SkillsCard
      data={data}
      onChange={setData}
      onRoll={toss}
      bonus={bonus}
      momentBonus={momentBonus}
    />
  );
  const partProps = {
    data,
    catalog,
    onChange: setData,
    onRoll: toss,
    onAttack: strike,
    testTotal: rolling.testTotal,
    onUse: spend,
    momentBonus,
  };
  const tabs = <SheetTabs {...partProps} part={part} onPartChange={setPart} />;
  return (
    <SheetFrame
      sheet={sheet}
      rolling={rolling}
      tokenData={data}
      narrow={narrow}
      fact={{ label: "Patente", value: rank?.name ?? "—" }}
      back={back}
      actions={actions}
      print={(campaign) => (
        <PrintSheet
          name={header.name}
          campaign={campaign}
          data={data}
          catalog={catalog}
          max={max}
        />
      )}
      onToss={toss}
      onTokenData={(patch) => setData((current) => ({ ...current, ...patch }))}
      onReload={onReload}
      footer={
        <>
          <VitalStrip data={data} max={max} />
          <SheetBar data={data} section={section} onPick={pickSection} />
        </>
      }
      subtitle={
        <>
          <p>
            {[role || (locked && "sem classe"), data.trail?.label].filter(Boolean).join(" · ")}
            {!data.klass && !locked && (
              <Button
                className="in-data-sections:min-h-11 max-md:my-1 md:max-[900px]:px-2.5 md:max-[900px]:leading-[1.2] md:max-[900px]:whitespace-normal md:max-[900px]:[&_svg]:hidden"
                onClick={() => setChoosingClass(true)}
              >
                <IconSchool aria-hidden="true" />
                Escolher classe
              </Button>
            )}
          </p>
          <ClassPicker
            open={choosingClass}
            onOpenChange={setChoosingClass}
            data={data}
            catalog={catalog}
            onPick={(klass) => {
              setData((current) => setClass(current, klass, catalog));
              setChoosingClass(false);
            }}
          />
        </>
      }
      middle={
        <div className="flex items-center gap-2 not-in-data-sections:max-[601px]:col-span-full in-data-sections:[grid-area:nex] in-data-sections:justify-self-start in-data-sections:gap-1.5">
          <span className="[font:600_var(--text-xs)/1_var(--font-sans)]">NEX</span>
          <Stepper
            label="o NEX"
            canLower={!locked && data.progression.nex > MIN_NEX}
            canRaise={!locked && data.progression.nex < MAX_NEX}
            onLower={() => setData(setNex(data, data.progression.nex - NEX_STEP, catalog))}
            onRaise={() => setData(setNex(data, data.progression.nex + NEX_STEP, catalog))}
          >
            <span className="min-w-18 [font:400_var(--text-nex)/1_var(--font-stencil)] text-center not-in-data-sections:max-[601px]:text-[length:var(--text-agent)] not-in-data-sections:max-[601px]:min-w-14 in-data-sections:min-w-[50px] in-data-sections:text-[length:var(--text-vital)]">
              {data.progression.nex}%
            </span>
          </Stepper>
        </div>
      }
    >
      {narrow ? (
        <>
          {section === "status" && (
            <div className="grid gap-[18px] min-w-0">
              {attributes}
              {vitals}
              {defenses}
              {conditions}
            </div>
          )}
          {section === "pericias" && skills}
          {section === "mais" && <SheetMore {...partProps} />}
          {section === part && tabs}
        </>
      ) : (
        <>
          <div className="contents @min-[721px]/sheet:grid gap-[18px] min-w-0 @max-[720px]/sheet:[&>:last-child]:order-1">
            {attributes}
            {vitals}
            {conditions}
          </div>
          <div className="contents @min-[721px]/sheet:grid grid-cols-1 items-start gap-[18px] min-w-0 [&>:first-child]:col-span-full @min-[1151px]/sheet:grid-cols-[340px_minmax(0,1fr)] @max-[720px]/sheet:[&>:not(:first-child)]:order-2">
            {defenses}
            {skills}
            {tabs}
          </div>
        </>
      )}
    </SheetFrame>
  );
}
