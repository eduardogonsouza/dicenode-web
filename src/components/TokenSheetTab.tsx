import { IconBook, IconListNumbers } from "@tabler/icons-react";
import type { FormEvent } from "react";
import { Link } from "react-router";
import { AttackList } from "@/components/AttackList";
import { ConditionName } from "@/components/ConditionName";
import { NumberField } from "@/components/NumberField";
import { inputClass } from "@/components/PaperControls";
import { Tags } from "@/components/Tags";
import { TextButton, textButtonClass } from "@/components/TextButton";
import { entryPath } from "@/utils/archive/entries";
import { archiveKeyOf, readNumber, readText } from "@/utils/archive/entries";
import { creatureAttacks } from "@/utils/archive/creatureRolls";
import { campaignVitals } from "@/utils/campaigns/resource";
import { withCampaign } from "@/utils/campaigns/scope";
import { vitalNames, type VitalKey } from "@/utils/characters/sheet";
import { elementLabel } from "@/utils/ordem/skills";
import {
  MAX_CONDITION_ROUNDS,
  MAX_TOKEN_CONDITIONS,
  MAX_TOKEN_HP,
} from "@/utils/tabletop/model/limits";
import { plural } from "@/utils/format";
import { NO_SHEETS, poolOf, poolsFor } from "@/utils/tabletop/model/linkedVitals";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import type { DrawerFact } from "@/utils/tabletop/shell/tokenDrawer";
import type { Creature } from "@/types/archive";
import type { CreatureLinks, ResourcePool, SheetLinks } from "@/types/editor";
import type { TabletopScene, TokenEntity } from "@/types/tabletop";
import { AmountForm } from "./AmountForm";
import { LinkedSheetView, OpenSheetLink } from "./LinkedSheetPanel";
import { PanelBand } from "./PanelBand";
import {
  PANEL_ACTIONS,
  PANEL_INK,
  PANEL_INK_SIZE,
  PANEL_INLINE,
  PANEL_SECTION,
  PANEL_SECTION_TITLE,
} from "@/components/panelClasses";

interface TokenSheetTabProps {
  scene: TabletopScene;
  token: TokenEntity;
  edit: EditDocument;
  patch: (values: Partial<TokenEntity>) => void;
  onAddToInitiative: (tokens: TokenEntity[]) => void;
  links?: SheetLinks;
  creatureLinks?: CreatureLinks;
  image?: string | null;
}

interface PoolRowProps {
  label: string;
  pool: TokenEntity["hp"];
  onCommit: (pool: TokenEntity["hp"]) => void;
}

const POOL_ROW_CLASS = [
  "grid grid-cols-[38px_1fr_auto_1fr] items-center gap-1.5 [font:700_var(--text-sm)/1_var(--font-sans)]",
  "[&_span]:text-muted [&_span]:text-center",
].join(" ");

const ACTIONS_SECTION_CLASS = `${PANEL_ACTIONS} mt-2.5`;

const ADD_CONDITION_CLASS = `${PANEL_INK} ${PANEL_INK_SIZE} pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']`;

const POOL_LABEL: Record<ResourcePool, string> = { hp: "PV", pe: "PE", san: "SAN", pd: "PD" };

const CREATURE_VITALS: readonly VitalKey[] = ["pv"];

const CREATURE_NOTE = "Criatura do bestiário: mudar a vida aqui vale só para este token.";
const TOKEN_NOTE = "Token sem ficha: a vida e as condições ficam salvas só nesta mesa.";

function bounded(value: number) {
  return Math.max(-MAX_TOKEN_HP, Math.min(MAX_TOKEN_HP, Math.round(value)));
}

function PoolRow({ label, pool, onCommit }: PoolRowProps) {
  const commit = (current: number, max: number) =>
    onCommit(
      current === 0 && max === 0
        ? undefined
        : { current: bounded(current), max: Math.max(0, bounded(max)) },
    );
  return (
    <div className={POOL_ROW_CLASS}>
      {label}
      <NumberField
        aria-label={`${label} atual`}
        className={inputClass}
        value={pool?.current ?? 0}
        onCommit={(current) => commit(current, pool?.max ?? 0)}
      />
      <span>/</span>
      <NumberField
        aria-label={`${label} máximo`}
        className={inputClass}
        value={pool?.max ?? 0}
        onCommit={(max) => commit(pool?.current ?? 0, max)}
      />
    </div>
  );
}

function creatureFacts(creature: Creature | undefined): DrawerFact[] {
  if (!creature) {
    return [];
  }
  const element = elementLabel(readText(creature.data, "elemento"));
  const vd = readNumber(creature.data, "vd");
  return [
    ...(element ? [{ label: "Elemento", value: element }] : []),
    ...(vd !== null ? [{ label: "VD", value: `${vd}` }] : []),
  ];
}

function OwnPools({
  token,
  patch,
  vitals,
}: Pick<TokenSheetTabProps, "token" | "patch"> & { vitals: readonly VitalKey[] }) {
  const title = `Pontos (${vitalNames(vitals)})`;
  return (
    <section className={PANEL_SECTION} aria-label={title}>
      <h3 className={PANEL_SECTION_TITLE}>{title}</h3>
      {poolsFor(vitals).map((key) => (
        <PoolRow
          key={key}
          label={POOL_LABEL[key]}
          pool={token[key]}
          onCommit={(pool) => patch({ [key]: pool })}
        />
      ))}
    </section>
  );
}

function withoutKey(rounds: TokenEntity["conditionRounds"], key: string) {
  const rest = Object.fromEntries(Object.entries(rounds ?? {}).filter(([name]) => name !== key));
  return Object.keys(rest).length > 0 ? rest : undefined;
}

function OwnConditions({ token, patch }: Pick<TokenSheetTabProps, "token" | "patch">) {
  const conditions = token.conditions ?? [];
  const rounds = token.conditionRounds;
  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("condition");
    const roundsField = event.currentTarget.elements.namedItem("rounds");
    if (!(field instanceof HTMLInputElement) || !(roundsField instanceof HTMLInputElement)) {
      return;
    }
    const value = field.value.trim().slice(0, 40);
    const count = Math.min(MAX_CONDITION_ROUNDS, Math.floor(Number(roundsField.value)));
    field.value = "";
    roundsField.value = "";
    if (value && !conditions.includes(value) && conditions.length < MAX_TOKEN_CONDITIONS) {
      patch({
        conditions: [...conditions, value],
        conditionRounds: count >= 1 ? { ...rounds, [value]: count } : rounds,
      });
    }
  };
  return (
    <section className={PANEL_SECTION} aria-label="Condições">
      <h3 className={PANEL_SECTION_TITLE}>Condições</h3>
      {conditions.length > 0 && (
        <Tags
          label="Condições do token"
          items={conditions.map((condition) => {
            const left = rounds?.[condition];
            const label = left ? `${condition} · ${plural(left, "rodada", "rodadas")}` : condition;
            return {
              label,
              content: <ConditionName name={condition}>{label}</ConditionName>,
              onRemove: () =>
                patch({
                  conditions: conditions.filter((entry) => entry !== condition),
                  conditionRounds: withoutKey(rounds, condition),
                }),
            };
          })}
        />
      )}
      <form className={PANEL_INLINE} onSubmit={add}>
        <input
          name="condition"
          aria-label="Nova condição"
          placeholder="Abalado, caído…"
          className={inputClass}
          maxLength={40}
        />
        <input
          name="rounds"
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_CONDITION_ROUNDS}
          aria-label="Rodadas que a condição dura, ou vazio para não acabar sozinha"
          placeholder="Rodadas"
          className={inputClass}
        />
        <button type="submit" className={ADD_CONDITION_CLASS}>
          Pôr
        </button>
      </form>
    </section>
  );
}

function OpenCreatureLink({
  creature,
  campaignId,
}: {
  creature: Creature;
  campaignId: string | null;
}) {
  return (
    <Link
      to={withCampaign(entryPath(archiveKeyOf(creature)), campaignId)}
      target="_blank"
      rel="noreferrer"
      className={textButtonClass()}
    >
      <IconBook aria-hidden="true" />
      Abrir no bestiário
    </Link>
  );
}

export function TokenSheetTab({
  scene,
  token,
  edit,
  patch,
  onAddToInitiative,
  links,
  creatureLinks,
  image = null,
}: TokenSheetTabProps) {
  const hp = poolOf(token, links?.sheets ?? NO_SHEETS, "hp");
  const creature = token.creatureId ? creatureLinks?.creatures.get(token.creatureId) : undefined;
  const damage = hp && (
    <section className={PANEL_SECTION} aria-label="Dano ou cura">
      <h3 className={PANEL_SECTION_TITLE}>Dano ou cura</h3>
      <AmountForm sceneId={scene.id} tokens={[token]} edit={edit} links={links} />
    </section>
  );

  return (
    <>
      {token.characterId && links ? (
        <LinkedSheetView
          characterId={token.characterId}
          links={links}
          shownName={token.name}
          image={image}
          damage={damage}
        />
      ) : (
        <>
          <PanelBand
            name={token.name}
            showName={false}
            image={image}
            facts={creatureFacts(creature)}
            note={token.creatureId ? CREATURE_NOTE : TOKEN_NOTE}
          />
          <OwnPools
            token={token}
            patch={patch}
            vitals={token.creatureId ? CREATURE_VITALS : campaignVitals(links?.resource ?? null)}
          />
          {damage}
          {creature && creatureLinks && (
            <AttackList attacks={creatureAttacks(creature.data)} onRoll={creatureLinks.onRoll} />
          )}
          <OwnConditions token={token} patch={patch} />
        </>
      )}
      <div className={ACTIONS_SECTION_CLASS}>
        {token.characterId && <OpenSheetLink characterId={token.characterId} />}
        {creature && creatureLinks && (
          <OpenCreatureLink creature={creature} campaignId={creatureLinks.campaignId} />
        )}
        <TextButton onClick={() => onAddToInitiative([token])}>
          <IconListNumbers aria-hidden="true" />
          Pôr na ordem de ação
        </TextButton>
      </div>
    </>
  );
}
