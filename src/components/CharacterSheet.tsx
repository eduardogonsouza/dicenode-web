import { AnimatePresence } from "motion/react";
import { IconCloudDownload, IconSchool, IconX } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { describeError } from "@/api/describeError";
import { useMomentBonus, useSheetRoll } from "@/hooks/characters/rolls";
import { MomentBonus } from "./MomentBonus";
import { DiceButton } from "./DiceButton";
import { RollHistory } from "./RollHistory";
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
import { boostNote, withBoost, withBoostsFrom } from "@/utils/characters/weaponBoost";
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
import { WrappingLine } from "./WrappingLine";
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
    savePortrait.mutate(imageAssetId, {
      onError: (error) => {
        setPortraitId(portraitId);
        toast.error(`O retrato não foi salvo. ${describeError(error)}`);
      },
    });
  };
  const narrow = useMediaQuery("(max-width: 760px)");
  const stacked = useMediaQuery("(max-width: 1100px)");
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
    <div
      className="grid gap-5 [--roll-min:88px] [--roll-dock:max(var(--roll-min),var(--roll-height,0px))] not-data-sections:data-[rolling=attack]:[--roll-min:130px] data-sections:data-[rolling=attack]:[--roll-min:180px] data-sections:[--vital-strip:32px] data-sections:[--sheet-bar:calc(var(--bottom-bar)+var(--vital-strip))] data-sections:content-start [@media_screen]:not-data-sections:not-data-rolling:pb-6 [@media_screen]:not-data-sections:data-rolling:pb-[calc(var(--roll-dock)+64px)] [@media_screen]:data-sections:not-data-rolling:pb-[calc(var(--sheet-bar)+16px)] [@media_screen]:data-sections:data-rolling:pb-[calc(var(--sheet-bar)+var(--roll-dock))] print:p-0 print:bg-none print:[&>:not([data-print-sheet])]:hidden"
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
        className="@container/sheet grid gap-5 min-w-0 print:[zoom:1]!"
        data-sheet-body
        style={{
          zoom: scale,
        }}
      >
        <div
          className="flex items-start gap-2 max-xs:gap-1.5 empty:hidden"
          data-tools-start={!back || undefined}
        >
          {back}
          {(recorded || actions) && (
            <div className="flex flex-wrap items-start justify-end gap-2 max-xs:gap-1.5 not-first:ml-auto">
              {recorded && (
                <>
                  <DiceButton
                    roll={roll}
                    busy={rolling.pending}
                    onRoll={(request) => rolling.toss(request)}
                  />
                  <RollHistory
                    characterId={record.id}
                    campaignId={record.campaignId}
                    master={campaign?.role === "master"}
                    onRepeat={toss}
                  />
                </>
              )}
              {actions}
            </div>
          )}
        </div>

        <div className="min-w-0" data-sections={stacked || undefined}>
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
            <div className="min-w-0 in-data-sections:[grid-area:name] [&_textarea]:w-full [&_textarea]:min-w-0 [&_textarea]:p-0 [&_textarea]:[font:800_var(--text-agent)/1.15_var(--font-sans)] [&_textarea]:tracking-[-0.015em] [&_textarea]:text-text [&_textarea]:bg-transparent [&_textarea]:border-0 [&_textarea]:border-b-2 [&_textarea]:border-transparent [&_textarea:not(:focus-visible)]:hover:border-line-strong [&_textarea]:focus-visible:outline-none [&_textarea]:focus-visible:border-line-strong max-md:in-data-sections:[&_textarea]:text-[length:var(--text-time)]! md:pointer-coarse:[&_textarea]:text-[length:var(--text-agent)]! not-in-data-sections:max-[601px]:[&_textarea]:text-[length:var(--text-vital)]! [&_p]:flex [&_p]:flex-wrap [&_p]:items-center [&_p]:gap-x-3 [&_p]:gap-y-1 [&_p]:m-0 [&_p]:mt-0.5 [&_p]:[font:700_var(--text-sm)/1.4_var(--font-sans)] in-data-sections:[&_p]:mt-0 in-data-sections:[&_p]:text-[length:var(--text-xs)]">
              <WrappingLine
                aria-label="Nome do agente"
                value={header.name}
                maxLength={160}
                disabled={locked}
                onText={(name) => setHeader({ ...header, name })}
                onBlur={() => {
                  if (!header.name.trim()) setHeader({ ...header, name: record.name });
                }}
              />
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
            </div>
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
            <dl className="m-0 flex max-[1361px]:flex-wrap gap-[18px] [&>div:not(:first-child)]:min-w-0 [&>div:first-child]:shrink-0 not-in-data-sections:max-[1361px]:col-span-2 not-in-data-sections:max-[1361px]:justify-self-start in-data-sections:[grid-area:facts] in-data-sections:grid in-data-sections:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] in-data-sections:gap-3 in-data-sections:pt-2 in-data-sections:border-t in-data-sections:border-line-strong [&_dt]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_dd]:max-w-[26ch] [&_dd]:m-0 [&_dd]:mt-0.5 [&_dd]:wrap-anywhere [&_:is(dd,textarea)]:[font:400_var(--text-md)/1.3_var(--font-sans)] [&_textarea]:w-[140px] [&_textarea]:min-w-0 [&_textarea]:p-0 [&_textarea]:text-text [&_textarea]:bg-transparent [&_textarea]:border-0 [&_textarea]:border-b [&_textarea]:border-line-strong [&_textarea]:focus-visible:outline-none in-data-sections:[&_:is(dd,textarea)]:text-[length:var(--text-sm)] in-data-sections:[&_textarea]:w-full">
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
                  <WrappingLine
                    id="player-name"
                    value={header.player}
                    maxLength={120}
                    disabled={locked}
                    onText={(player) => setHeader({ ...header, player })}
                  />
                </dd>
              </div>
            </dl>
            <p
              className="m-0 justify-self-end px-1.5 py-0.5 [font:400_var(--text-xs)/1.2_var(--font-sans)] border border-dashed border-line rounded-sm not-data-[state=saved]:not-data-[state=saving]:font-bold not-data-[state=saved]:not-data-[state=saving]:border-solid not-data-[state=saved]:not-data-[state=saving]:border-line-strong not-in-data-sections:max-[601px]:col-span-full not-in-data-sections:max-[601px]:justify-self-start in-data-sections:[grid-area:nex] in-data-sections:self-center"
              data-state={state}
              role="status"
            >
              {SAVE_LABELS[state]}
            </p>
          </AgentHeader>
        </div>

        <SheetNotice state={state} onReload={onReload} />

        <fieldset
          className="grid grid-cols-1 @min-[721px]/sheet:grid-cols-[300px_minmax(0,1fr)] items-start gap-[18px] min-w-0 m-0 p-0 border-0 [&_section>header]:items-center [&_section>header]:min-h-[38px] [&_section>header]:pb-3 [&_section>header>h2]:[font:700_var(--text-xl)/1.2_var(--font-sans)] [&_section>header>h2]:tracking-[-0.01em] disabled:[&_section:not(section_section)]:opacity-85"
          disabled={locked}
        >
          <legend className="sr-only">Ficha de {header.name}</legend>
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
    <button
      className="grid flex-none place-items-center size-8 text-text bg-transparent border border-line focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 [&_svg]:size-[18px]"
      type="button"
      aria-label="Fechar a rolagem"
      onClick={onClick}
    >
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
