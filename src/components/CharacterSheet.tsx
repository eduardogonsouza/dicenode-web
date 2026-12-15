import { AnimatePresence } from "motion/react";
import { IconCloudDownload, IconX } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { useSheetRoll } from "@/hooks/characters/rolls";
import { RollHistory, RollHistoryPanel } from "./RollHistory";
import { updateCharacter } from "@/api/characters";
import { AgentHeader } from "./Portrait";
import { characterKeys } from "@/hooks/characters/queries";
import { MAX_NEX, MIN_NEX } from "@/utils/characters/normalize";
import { useCampaigns } from "@/hooks/campaigns/queries";
import { AttackReadout } from "./AttackReadout";
import type { SaveState } from "@/types/character";
import { patente, setNex } from "@/utils/characters/sheet";
import { AttributesCard, SkillsCard } from "./SheetCards";
import { ConditionsCard } from "./SheetConditions";
import { DefensesCard } from "./SheetDefenses";
import { VitalsCard } from "@/screens/Players/components/SheetVitals";
import { SheetBar, SheetMore, type SheetSection } from "./SheetBar";
import { isPart, SheetTabs, type Part } from "./SheetTabs";
import type { CharacterSheetSession } from "@/hooks/characters/useCharacterSheet";
import styles from "@/styles/characters.module.scss";
import { Notice } from "@/components/Notice";
import { TextButton } from "@/components/TextButton";
import { Stepper } from "@/components/Stepper";
import { characterPoseIds, TOKEN_POSE_SLOTS } from "@/utils/tabletop/model/tokenVariants";
import { useMediaQuery } from "@/hooks/browser";
import { useSheetScale } from "@/utils/characters/sheetScale";
import { PrintSheet } from "./PrintSheet";

export const SAVE_LABELS: Record<SaveState, string> = {
  saved: "salva",
  saving: "salvando…",
  conflict: "alguém mudou esta ficha",
  readonly: "só leitura",
  failed: "não salvou",
};

const NEX_STEP = 5;

interface CharacterSheetProps {
  sheet: CharacterSheetSession;
  onReload: () => void;
  children?: ReactNode;
}

export function CharacterSheet({ sheet, onReload, children }: CharacterSheetProps) {
  const { record, catalog, data, setData, changeVitals, header, setHeader, state, locked, max } =
    sheet;
  const rank = patente(data, catalog);
  const role = [data.klass?.label, data.origin?.label].filter(Boolean).join(" · ");
  const recorded = state !== "readonly";
  const { roll, attack, toss, strike, clear } = useSheetRoll(record.id, recorded);
  const shown = attack ?? (roll && { test: roll, damage: null, critical: false });
  const campaigns = useCampaigns();
  const campaign = campaigns.data?.find((entry) => entry.id === record.campaignId);
  const campaignName = record.campaignId ? (campaign?.name ?? "—") : "sem campanha";
  const client = useQueryClient();
  const [portraitId, setPortraitId] = useState(record.imageAssetId);
  const savePortrait = useMutation({
    mutationFn: (imageAssetId: string | null) => updateCharacter(record.id, { imageAssetId }),
    onSuccess: () => void client.invalidateQueries({ queryKey: characterKeys.list }),
  });
  const changePortrait = (imageAssetId: string | null) => {
    setPortraitId(imageAssetId);
    savePortrait.mutate(imageAssetId);
  };
  const narrow = useMediaQuery("(max-width: 760px)");
  const scale = useSheetScale();
  const [part, setPart] = useState<Part>("combate");
  const [section, setSection] = useState<SheetSection>("status");
  const shows = (target: SheetSection) => !narrow || target === section;
  const pickSection = (next: SheetSection) => {
    setSection(next);
    if (isPart(next)) setPart(next);
    window.scrollTo({ top: 0 });
  };

  return (
    <div
      className={styles.charactersSheetPage}
      data-rolling={attack ? "attack" : roll ? "" : undefined}
      data-sections={narrow || undefined}
      style={{ zoom: scale }}
    >
      <h1 className="sr-only">Ficha de {header.name}</h1>
      {children}
      <PrintSheet
        name={header.name}
        campaign={campaignName}
        data={data}
        catalog={catalog}
        max={max}
      />

      <AgentHeader
        name={header.name}
        portraitId={portraitId}
        tokenId={data.tokenAssetId}
        variantIds={data.tokenVariantAssetIds}
        locked={locked}
        onPortrait={changePortrait}
        onToken={(tokenAssetId) => setData((current) => ({ ...current, tokenAssetId }))}
        onVariants={(assetId) =>
          setData((current) => {
            const poses = characterPoseIds(
              current.tokenVariantAssetIds,
              current.tokenAssetId ?? portraitId,
            );
            if (poses.includes(assetId) || poses.length >= TOKEN_POSE_SLOTS) return current;
            return { ...current, tokenVariantAssetIds: [...poses, assetId] };
          })
        }
      >
        <div
          className={`${styles.charactersAgentName} max-[601px]:not-in-data-sections:[&_input]:text-[24px] pointer-coarse:not-in-data-sections:[&_input]:text-[30px] pointer-coarse:max-[601px]:not-in-data-sections:[&_input]:text-[24px]`}
        >
          <input
            aria-label="Nome do agente"
            value={header.name}
            maxLength={160}
            disabled={locked}
            onChange={(event) => setHeader({ ...header, name: event.currentTarget.value })}
          />
          <p>{[role || "sem classe", data.trail?.label].filter(Boolean).join(" · ")}</p>
        </div>
        <div className={`${styles.charactersNex} max-[601px]:not-in-data-sections:col-span-full`}>
          <span className={styles.charactersNexLabel}>NEX</span>
          <Stepper
            label="o NEX"
            canLower={!locked && data.progression.nex > MIN_NEX}
            canRaise={!locked && data.progression.nex < MAX_NEX}
            onLower={() => setData(setNex(data, data.progression.nex - NEX_STEP, catalog))}
            onRaise={() => setData(setNex(data, data.progression.nex + NEX_STEP, catalog))}
          >
            <span
              className={`${styles.charactersNexValue} max-[601px]:not-in-data-sections:text-[30px] max-[601px]:not-in-data-sections:min-w-14`}
            >
              {data.progression.nex}%
            </span>
          </Stepper>
        </div>
        <dl
          className={`${styles.charactersAgentFacts} max-[1361px]:not-in-data-sections:col-span-2 max-[1361px]:not-in-data-sections:justify-self-start`}
        >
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
                onChange={(event) => setHeader({ ...header, player: event.currentTarget.value })}
              />
            </dd>
          </div>
        </dl>
        <p
          className={`${styles.charactersSaveState} max-[1361px]:not-in-data-sections:justify-self-end max-[601px]:not-in-data-sections:col-span-full max-[601px]:not-in-data-sections:justify-self-start`}
          data-state={state}
          role="status"
        >
          {SAVE_LABELS[state]}
        </p>
      </AgentHeader>

      <SheetNotice state={state} onReload={onReload} />

      <fieldset
        className={`${styles.charactersBoard} @max-[1281px]/sheet:grid-cols-[minmax(280px,320px)_minmax(0,1fr)] @max-[721px]/sheet:grid-cols-1`}
        disabled={locked}
      >
        <legend className="visually-hidden">Ficha de {header.name}</legend>
        {shows("status") && (
          <div className={styles.charactersStatus}>
            <AttributesCard data={data} catalog={catalog} onChange={setData} onRoll={toss} />
            <VitalsCard data={data} max={max} onChange={setData} onVitals={changeVitals} />
            <ConditionsCard data={data} catalog={catalog} max={max} onVitals={changeVitals} />
            <DefensesCard data={data} onChange={setData} />
          </div>
        )}
        {shows("pericias") && <SkillsCard data={data} onChange={setData} onRoll={toss} />}
        {narrow && section === "mais" && (
          <SheetMore
            data={data}
            catalog={catalog}
            onChange={setData}
            onRoll={toss}
            onAttack={strike}
            rolls={
              recorded && (
                <RollHistoryPanel
                  className={styles.rollHistoryInline}
                  characterId={record.id}
                  campaignId={record.campaignId}
                  master={campaign?.role === "master"}
                />
              )
            }
          />
        )}
        {shows(part) && (
          <SheetTabs
            data={data}
            catalog={catalog}
            onChange={setData}
            onRoll={toss}
            onAttack={strike}
            part={part}
            onPartChange={setPart}
          />
        )}
      </fieldset>

      {narrow && <SheetBar data={data} section={section} onPick={pickSection} />}

      {recorded && !narrow && (
        <RollHistory
          characterId={record.id}
          campaignId={record.campaignId}
          master={campaign?.role === "master"}
        />
      )}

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
    <button type="button" aria-label="Fechar a rolagem" onClick={onClick}>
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
