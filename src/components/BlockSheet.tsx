import {
  IconBackpack,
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
import { FreeItems } from "@/components/FreeItems";
import { PrintRows } from "@/components/PrintRows";
import { SheetBookPick } from "@/components/SheetBookPick";
import { PointsStrip, SectionBar } from "@/components/SheetBarParts";
import { SheetFrame } from "@/components/SheetFrame";
import { useMediaQuery } from "@/hooks/browser";
import { useSheetRoll } from "@/hooks/characters/rolls";
import type { FreeSheetSession } from "@/hooks/characters/useBlockSheet";
import { systemOf } from "@/utils/systems/systems";
import { useShellMenu } from "@/hooks/shellMenu";
import { barValues } from "@/utils/systems/blockSheet";
import { FREE_ITEM_KINDS } from "@/utils/systems/receive";
import { CONDITION_KINDS } from "@/utils/systems/received";

interface BlockSheetProps {
  sheet: FreeSheetSession;
  onReload: () => void;
  back?: ReactNode;
  actions?: ReactNode;
}

type Section = "status" | "numeros" | "rolagens" | "itens" | "anotacoes";

const SECTIONS = [
  { value: "status", label: "Status", icon: IconHeartbeat },
  { value: "numeros", label: "Números", icon: IconListNumbers },
  { value: "rolagens", label: "Rolagens", icon: IconDice5 },
  { value: "itens", label: "Itens", icon: IconBackpack },
  { value: "anotacoes", label: "Notas", icon: IconNotes },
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
  const conditions = (
    <TypedConditionsCard
      record={record}
      conditions={data.conditions}
      book={<SheetBookPick small sheet={sheet} kinds={CONDITION_KINDS} noun="condição" />}
      onBars={changeBars}
    />
  );
  const numbers = <NumbersCard data={data} onChange={setData} />;
  const rolls = <RollsCard data={data} onChange={setData} onRoll={rolling.toss} />;
  const items = (
    <FreeItems
      data={data}
      disabled={state === "readonly"}
      book={<SheetBookPick sheet={sheet} kinds={FREE_ITEM_KINDS} noun="item" />}
      onChange={setData}
      onRoll={rolling.toss}
    />
  );
  const notes = <NotesCard data={data} onChange={setData} />;
  return (
    <SheetFrame
      sheet={sheet}
      rolling={rolling}
      tokenData={data}
      narrow={narrow}
      fact={{ label: "Sistema", value: systemOf(sheet.record.system)?.name ?? sheet.record.system }}
      back={back}
      actions={actions}
      print={(campaign) => (
        <BlockPrint name={header.name} player={header.player} campaign={campaign} data={data}>
          <PrintRows
            title="Itens"
            heads={["Nome", "Quantidade", "Rolagens", "Descrição"]}
            rows={data.items.map(({ name, quantity, rolls, text }) => [
              name,
              `${quantity}`,
              rolls.map((roll) => `${roll.name} ${roll.dice}`).join(" · "),
              text,
            ])}
          />
        </BlockPrint>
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
          {section === "itens" && items}
          {section === "anotacoes" && notes}
        </div>
      ) : (
        <>
          <div className="grid gap-[18px] min-w-0">
            {bars}
            {conditions}
          </div>
          <div className="grid grid-cols-1 items-start gap-[18px] min-w-0 @min-[1001px]/sheet:grid-cols-2 [&>:nth-last-child(-n+2)]:col-span-full">
            {numbers}
            {rolls}
            {items}
            {notes}
          </div>
        </>
      )}
    </SheetFrame>
  );
}
