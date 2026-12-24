import { AnimatePresence } from "motion/react";
import { IconCloudDownload, IconSchool, IconX } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { useMomentBonus, useSheetRoll } from "@/hooks/characters/rolls";
import { MomentBonus } from "./MomentBonus";
import { RollHistory, RollHistoryPanel } from "./RollHistory";
import { updateCharacter } from "@/api/characters";
import { AgentHeader } from "./Portrait";
import { characterKeys } from "@/hooks/characters/queries";
import { MAX_NEX, MIN_NEX } from "@/utils/characters/normalize";
import { useCampaigns } from "@/hooks/campaigns/queries";
import { AttackReadout } from "./AttackReadout";
import type { SaveState } from "@/types/character";
import { patente, setClass, setNex } from "@/utils/characters/sheet";
import { effortKey, effortUnit, type ResourceUse } from "@/utils/characters/spending";
import { applyVitalsDiff } from "@/utils/characters/vitalsDiff";
import { undoDiff } from "@/utils/tabletop/model/linkedVitals";
import { toastUndo } from "@/components/Toaster";
import { SAVED_ON_ACCOUNT, SAVING } from "@/utils/saveLabels";
import { Button } from "@/components/Button";
import { ClassPicker } from "./SheetPickers";
import { AttributesCard, SkillsCard } from "./SheetCards";
import { ConditionsCard } from "./SheetConditions";
import { DefensesCard } from "./SheetDefenses";
import { VitalsCard } from "@/screens/Players/components/SheetVitals";
import { SheetBar, SheetMore, VitalStrip, type SheetSection } from "./SheetBar";
import { isPart, SheetTabs, type Part } from "./SheetTabs";
import type { CharacterSheetSession } from "@/hooks/characters/useCharacterSheet";
import { Notice } from "@/components/Notice";
import { TextButton } from "@/components/TextButton";
import { Stepper } from "@/components/Stepper";
import { useMediaQuery } from "@/hooks/browser";
import { useSheetScale } from "@/utils/characters/sheetScale";
import { PrintSheet } from "./PrintSheet";
const CLOSE_ROLL = [
  "grid flex-none place-items-center size-8 text-text bg-transparent border border-line",
  "focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 [&_svg]:size-[18px]",
].join(" ");
const SHEET_PAGE = [
  "grid gap-5 [--roll-min:88px] [--roll-dock:max(var(--roll-min),var(--roll-height,0px))] not-data-sections:data-[rolling=attack]:[--roll-min:130px]",
  "data-sections:data-[rolling=attack]:[--roll-min:180px] data-sections:[--vital-strip:32px] data-sections:[--sheet-bar:calc(var(--bottom-bar)+var(--vital-strip))]",
  "data-sections:content-start [@media_screen]:not-data-sections:not-data-rolling:pb-6",
  "[@media_screen]:not-data-sections:data-rolling:pb-[calc(var(--roll-dock)+64px)]",
  "[@media_screen]:data-sections:not-data-rolling:pb-[calc(var(--sheet-bar)+16px)]",
  "[@media_screen]:data-sections:data-rolling:pb-[calc(var(--sheet-bar)+var(--roll-dock))]",
  "print:p-0 print:bg-none print:[&>:not([data-print-sheet])]:hidden",
].join(" ");
const SHEET_SCALED = "@container/sheet grid gap-5 min-w-0 print:[zoom:1]!";
const TOOLS = "flex items-start gap-2 max-md:*:min-h-11 empty:hidden";
const TOOLS_END = "flex items-start gap-2 not-first:ml-auto";
const CHOOSE_CLASS =
  "in-data-sections:min-h-11 max-md:my-1 md:max-[900px]:px-2.5 md:max-[900px]:leading-[1.2] md:max-[900px]:whitespace-normal md:max-[900px]:[&_svg]:hidden";
const AGENT_NAME = [
  "min-w-0 in-data-sections:[grid-area:name] [&_input]:w-full [&_input]:min-w-0 [&_input]:p-0",
  "[&_input]:[font:800_var(--text-agent)/1.15_var(--font-sans)] [&_input]:tracking-[-0.015em]",
  "[&_input]:text-text [&_input]:bg-transparent [&_input]:border-0 [&_input]:border-b-2",
  "[&_input]:border-transparent [&_input:not(:focus-visible)]:hover:border-line-strong",
  "[&_input]:focus-visible:outline-none [&_input]:focus-visible:border-line-strong",
  "in-data-sections:[&_input]:text-[length:var(--text-time)]!",
  "pointer-coarse:not-in-data-sections:min-[602px]:[&_input]:text-[length:var(--text-agent)]!",
  "not-in-data-sections:max-[601px]:[&_input]:text-[length:var(--text-vital)]! [&_p]:flex [&_p]:flex-wrap",
  "[&_p]:items-center [&_p]:gap-x-3 [&_p]:gap-y-1 [&_p]:m-0 [&_p]:mt-0.5",
  "[&_p]:[font:700_var(--text-sm)/1.4_var(--font-sans)] in-data-sections:[&_p]:mt-0",
  "in-data-sections:[&_p]:text-[length:var(--text-xs)]",
].join(" ");
const NEX = [
  "flex items-center gap-2 not-in-data-sections:max-[601px]:col-span-full in-data-sections:[grid-area:nex]",
  "in-data-sections:justify-self-start in-data-sections:gap-1.5",
].join(" ");
const NEX_LABEL = "[font:600_var(--text-xs)/1_var(--font-sans)]";
const NEX_VALUE = [
  "min-w-18 [font:400_var(--text-nex)/1_var(--font-stencil)] text-center",
  "not-in-data-sections:max-[601px]:text-[length:var(--text-agent)] not-in-data-sections:max-[601px]:min-w-14",
  "in-data-sections:min-w-[50px] in-data-sections:text-[length:var(--text-vital)]",
].join(" ");
const AGENT_FACTS = [
  "m-0 flex flex-wrap gap-[18px] not-in-data-sections:max-[1361px]:col-span-2",
  "not-in-data-sections:max-[1361px]:justify-self-start in-data-sections:[grid-area:facts]",
  "in-data-sections:grid in-data-sections:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] in-data-sections:gap-3",
  "in-data-sections:pt-2 in-data-sections:border-t in-data-sections:border-line-strong",
  "[&_dt]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_dd]:max-w-[26ch] [&_dd]:m-0 [&_dd]:mt-0.5",
  "[&_dd]:wrap-anywhere [&_:is(dd,input)]:[font:400_var(--text-md)/1.3_var(--font-sans)] [&_input]:w-[140px]",
  "[&_input]:min-w-0 [&_input]:p-0 [&_input]:text-text [&_input]:bg-transparent [&_input]:border-0",
  "[&_input]:border-b [&_input]:border-line-strong [&_input]:focus-visible:outline-none",
  "in-data-sections:[&_:is(dd,input)]:text-[length:var(--text-sm)] in-data-sections:[&_input]:w-full",
].join(" ");
const SAVE_STATE = [
  "m-0 justify-self-end px-1.5 py-0.5 [font:400_var(--text-xs)/1.2_var(--font-sans)] border border-dashed",
  "border-line rounded-sm not-data-[state=saved]:not-data-[state=saving]:font-bold",
  "not-data-[state=saved]:not-data-[state=saving]:border-solid",
  "not-data-[state=saved]:not-data-[state=saving]:border-line-strong",
  "not-in-data-sections:max-[601px]:col-span-full not-in-data-sections:max-[601px]:justify-self-start",
  "in-data-sections:[grid-area:nex] in-data-sections:self-center",
].join(" ");
const BOARD = [
  "grid grid-cols-1 @min-[721px]/sheet:grid-cols-[300px_minmax(0,1fr)]",
  "items-start gap-[18px] min-w-0 m-0 p-0 border-0",
  "[&_section>header>h2]:[font:700_var(--text-xl)/1.2_var(--font-sans)] [&_section>header>h2]:tracking-[-0.01em] disabled:[&_section:not(section_section)]:opacity-85",
].join(" ");
const COLUMN = "grid gap-[18px] min-w-0";
const SIDE =
  "contents @min-[721px]/sheet:grid gap-[18px] min-w-0 @max-[720px]/sheet:[&>:last-child]:order-1";
const PLAY = [
  "contents @min-[721px]/sheet:grid grid-cols-1 items-start gap-[18px] min-w-0 [&>:first-child]:col-span-full",
  "@min-[1151px]/sheet:grid-cols-[340px_minmax(0,1fr)] @max-[720px]/sheet:[&>:not(:first-child)]:order-2",
].join(" ");
const ROLL_HISTORY_INLINE = "grid pb-2 bg-surface border border-line rounded-md";
export const SAVE_LABELS: Record<SaveState, string> = {
  saved: SAVED_ON_ACCOUNT,
  saving: SAVING,
  conflict: "alguém mudou esta ficha",
  readonly: "só leitura",
  failed: "não salvou",
};
const NEX_STEP = 5;
interface CharacterSheetProps {
  sheet: CharacterSheetSession;
  onReload: () => void;
  back?: ReactNode;
  actions?: ReactNode;
}
export function CharacterSheet({ sheet, onReload, back, actions }: CharacterSheetProps) {
  const { record, catalog, data, setData, changeVitals, header, setHeader, state, locked, max } =
    sheet;
  const rank = patente(data, catalog);
  const role = [data.klass?.label, data.origin?.label].filter(Boolean).join(" · ");
  const recorded = state !== "readonly";
  const rolling = useSheetRoll(record.id, recorded);
  const { roll, attack, clear } = rolling;
  const { bonus, setBonus, toss, strike } = useMomentBonus(rolling);
  const shown =
    attack ??
    (roll && {
      test: roll,
      damage: null,
      critical: false,
    });
  const campaigns = useCampaigns();
  const campaign = campaigns.data?.find((entry) => entry.id === record.campaignId);
  const campaignName = record.campaignId ? (campaign?.name ?? "—") : "sem campanha";
  const client = useQueryClient();
  const [portraitId, setPortraitId] = useState(record.imageAssetId);
  const savePortrait = useMutation({
    mutationFn: (imageAssetId: string | null) =>
      updateCharacter(record.id, {
        imageAssetId,
      }),
    onSuccess: () =>
      void client.invalidateQueries({
        queryKey: characterKeys.list,
      }),
  });
  const changePortrait = (imageAssetId: string | null) => {
    setPortraitId(imageAssetId);
    savePortrait.mutate(imageAssetId);
  };
  const narrow = useMediaQuery("(max-width: 760px)");
  const scale = useSheetScale();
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
  const spend = ({ title, cost, bonus: gained, roll: request, note }: ResourceUse) => {
    const diff = { [effortKey(data)]: -cost };
    const undo = undoDiff(data, applyVitalsDiff(data, diff));
    changeVitals(diff);
    if (request) toss(request);
    if (gained > 0) setBonus((current) => current + gained);
    const summary = [`−${cost} ${effortUnit(data)}`, note].filter(Boolean).join(". ");
    toastUndo(`${title}: ${summary}.`, () => {
      changeVitals(undo);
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
    />
  );
  const conditions = (
    <ConditionsCard data={data} catalog={catalog} max={max} onVitals={changeVitals} />
  );
  const defenses = <DefensesCard data={data} onChange={setData} />;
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
    onUse: spend,
    momentBonus,
  };
  const tabs = <SheetTabs {...partProps} part={part} onPartChange={setPart} />;
  return (
    <div
      className={SHEET_PAGE}
      data-rolling={attack ? "attack" : roll ? "" : undefined}
      data-sections={narrow || undefined}
    >
      <h1 className="sr-only">Ficha de {header.name}</h1>
      <PrintSheet
        name={header.name}
        campaign={campaignName}
        data={data}
        catalog={catalog}
        max={max}
      />

      <div
        className={SHEET_SCALED}
        data-sheet-body
        style={{
          zoom: scale,
        }}
      >
        <div className={TOOLS} data-tools-start={!back || undefined}>
          {back}
          {((recorded && !narrow) || actions) && (
            <div className={TOOLS_END}>
              {recorded && !narrow && (
                <RollHistory
                  characterId={record.id}
                  campaignId={record.campaignId}
                  master={campaign?.role === "master"}
                />
              )}
              {actions}
            </div>
          )}
        </div>

        <AgentHeader
          name={header.name}
          portraitId={portraitId}
          tokenId={data.tokenAssetId}
          variantData={data}
          locked={locked}
          onPortrait={changePortrait}
          onToken={(tokenAssetId) =>
            setData((current) => ({
              ...current,
              tokenAssetId,
            }))
          }
          onVariants={(next) =>
            setData((current) => ({
              ...current,
              ...next,
            }))
          }
        >
          <div className={AGENT_NAME}>
            <input
              aria-label="Nome do agente"
              value={header.name}
              maxLength={160}
              disabled={locked}
              onChange={(event) =>
                setHeader({
                  ...header,
                  name: event.currentTarget.value,
                })
              }
            />
            <p>
              {[role || (locked && "sem classe"), data.trail?.label].filter(Boolean).join(" · ")}
              {!data.klass && !locked && (
                <Button className={CHOOSE_CLASS} onClick={() => setChoosingClass(true)}>
                  <IconSchool aria-hidden="true" />
                  Escolher classe
                </Button>
              )}
            </p>
            <ClassPicker
              open={choosingClass}
              onOpenChange={setChoosingClass}
              catalog={catalog}
              onPick={(klass) => {
                setData((current) => setClass(current, klass, catalog));
                setChoosingClass(false);
              }}
            />
          </div>
          <div className={NEX}>
            <span className={NEX_LABEL}>NEX</span>
            <Stepper
              label="o NEX"
              canLower={!locked && data.progression.nex > MIN_NEX}
              canRaise={!locked && data.progression.nex < MAX_NEX}
              onLower={() => setData(setNex(data, data.progression.nex - NEX_STEP, catalog))}
              onRaise={() => setData(setNex(data, data.progression.nex + NEX_STEP, catalog))}
            >
              <span className={NEX_VALUE}>{data.progression.nex}%</span>
            </Stepper>
          </div>
          <dl className={AGENT_FACTS}>
            <div>
              <dt>Patente</dt>
              <dd>{rank?.name ?? "—"}</dd>
            </div>
            <div>
              <dt>Campanha</dt>
              <dd>{campaignName}</dd>
            </div>
            <div>
              <dt>
                <label htmlFor="player-name">Jogador</label>
              </dt>
              <dd>
                <input
                  id="player-name"
                  value={header.player}
                  maxLength={120}
                  disabled={locked}
                  onChange={(event) =>
                    setHeader({
                      ...header,
                      player: event.currentTarget.value,
                    })
                  }
                />
              </dd>
            </div>
          </dl>
          <p className={SAVE_STATE} data-state={state} role="status">
            {SAVE_LABELS[state]}
          </p>
        </AgentHeader>

        <SheetNotice state={state} onReload={onReload} />

        <fieldset className={BOARD} disabled={locked}>
          <legend className="sr-only">Ficha de {header.name}</legend>
          {narrow ? (
            <>
              {section === "status" && (
                <div className={COLUMN}>
                  {attributes}
                  {vitals}
                  {defenses}
                  {conditions}
                </div>
              )}
              {section === "pericias" && skills}
              {section === "mais" && (
                <SheetMore
                  {...partProps}
                  rolls={
                    recorded && (
                      <RollHistoryPanel
                        className={ROLL_HISTORY_INLINE}
                        characterId={record.id}
                        campaignId={record.campaignId}
                        master={campaign?.role === "master"}
                      />
                    )
                  }
                />
              )}
              {section === part && tabs}
            </>
          ) : (
            <>
              <div className={SIDE}>
                {attributes}
                {vitals}
                {conditions}
              </div>
              <div className={PLAY}>
                {defenses}
                {skills}
                {tabs}
              </div>
            </>
          )}
        </fieldset>
      </div>

      {narrow && <VitalStrip data={data} max={max} />}
      {narrow && <SheetBar data={data} section={section} onPick={pickSection} />}

      <AnimatePresence>
        {shown && (
          <AttackReadout key="roll" attack={shown}>
            <CloseRoll onClick={clear} />
          </AttackReadout>
        )}
      </AnimatePresence>
    </div>
  );
}
function CloseRoll({ onClick }: { onClick: () => void }) {
  return (
    <button className={CLOSE_ROLL} type="button" aria-label="Fechar a rolagem" onClick={onClick}>
      <IconX aria-hidden="true" />
    </button>
  );
}
function SheetNotice({ state, onReload }: { state: SaveState; onReload: () => void }) {
  if (state === "conflict") {
    return (
      <Notice
        tone="alert"
        actions={
          <TextButton onClick={onReload}>
            <IconCloudDownload aria-hidden="true" />
            Abrir a versão mais nova
          </TextButton>
        }
      >
        Alguém salvou esta ficha enquanto você editava. Suas mudanças desde então não foram
        gravadas.
      </Notice>
    );
  }
  if (state === "readonly") {
    return <Notice>Só quem criou a ficha e o mestre da campanha podem mudar esta ficha.</Notice>;
  }
  if (state === "failed") {
    return (
      <Notice tone="alert">Não deu para salvar agora. A próxima mudança tenta de novo.</Notice>
    );
  }
  return null;
}
