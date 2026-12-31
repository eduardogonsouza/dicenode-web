import {
  IconDice5,
  IconHeartbeat,
  IconListNumbers,
  IconMenu2,
  IconNotes,
} from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { BlockPrint } from "@/components/BlockPrint";
import {
  BarsCard,
  NotesCard,
  NumbersCard,
  RollsCard,
  TypedConditionsCard,
} from "@/components/BlockCards";
import { PointsStrip, SectionBar } from "@/components/SheetBarParts";
import { SheetFrame } from "@/components/SheetFrame";
import { useMediaQuery } from "@/hooks/browser";
import { useSheetRoll } from "@/hooks/characters/rolls";
import type { BlockSheetSession } from "@/hooks/characters/useBlockSheet";
import { useShellMenu } from "@/hooks/shellMenu";
import { barValues } from "@/utils/systems/blockSheet";

interface BlockSheetProps {
  sheet: BlockSheetSession;
  onReload: () => void;
  back?: ReactNode;
  actions?: ReactNode;
}

type Section = "status" | "numeros" | "rolagens" | "anotacoes";

const SECTIONS = [
  { value: "status", label: "Status", icon: IconHeartbeat },
  { value: "numeros", label: "Números", icon: IconListNumbers },
  { value: "rolagens", label: "Rolagens", icon: IconDice5 },
  { value: "anotacoes", label: "Anotações", icon: IconNotes },
] as const;

const MENU = { value: "menu", label: "Menu", icon: IconMenu2 } as const;

const STRIP_BARS = 3;

export function BlockSheet({ sheet, onReload, back, actions }: BlockSheetProps) {
  const { record, data, setData, changeBars, header, state } = sheet;
  const rolling = useSheetRoll(record.id, state !== "readonly");
  const narrow = useMediaQuery("(max-width: 760px)");
  const openMenu = useShellMenu();
  const [section, setSection] = useState<Section>("status");
  const pick = (next: Section | "menu") => {
    if (next === "menu") {
      openMenu?.();
      return;
    }
    setSection(next);
    window.scrollTo({ top: 0 });
  };
  const bars = <BarsCard data={data} onChange={setData} onBars={changeBars} />;
  const conditions = <TypedConditionsCard conditions={data.conditions} onBars={changeBars} />;
  const numbers = <NumbersCard data={data} onChange={setData} />;
  const rolls = <RollsCard data={data} onChange={setData} onRoll={rolling.toss} />;
  const notes = <NotesCard data={data} onChange={setData} />;
  return (
    <SheetFrame
      sheet={sheet}
      rolling={rolling}
      tokenData={data}
      narrow={narrow}
      fact={{ label: "Sistema", value: "Livre" }}
      back={back}
      actions={actions}
      print={(campaign) => (
        <BlockPrint name={header.name} player={header.player} campaign={campaign} data={data} />
      )}
      onToss={rolling.toss}
      onTokenData={(patch) => setData((current) => ({ ...current, ...patch }))}
      onReload={onReload}
      footer={
        <>
          <PointsStrip
            points={barValues(data)
              .slice(0, STRIP_BARS)
              .map(({ id, name, current, max }) => ({ id, label: name, name, current, max }))}
          />
          <SectionBar
            items={openMenu ? [...SECTIONS, MENU] : SECTIONS}
            section={section}
            onPick={pick}
          />
        </>
      }
    >
      {narrow ? (
        <div className="grid gap-[18px] min-w-0">
          {section === "status" && (
            <>
              {bars}
              {conditions}
            </>
          )}
          {section === "numeros" && numbers}
          {section === "rolagens" && rolls}
          {section === "anotacoes" && notes}
        </div>
      ) : (
        <>
          <div className="grid gap-[18px] min-w-0">
            {bars}
            {conditions}
          </div>
          <div className="grid grid-cols-1 items-start gap-[18px] min-w-0 @min-[1001px]/sheet:grid-cols-2 [&>:last-child]:col-span-full">
            {numbers}
            {rolls}
            {notes}
          </div>
        </>
      )}
    </SheetFrame>
  );
}
