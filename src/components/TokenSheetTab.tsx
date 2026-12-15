import { IconBook, IconListNumbers } from "@tabler/icons-react";
import type { FormEvent } from "react";
import { Link } from "react-router";
import { AttackList } from "@/components/AttackList";
import { NumberField } from "@/components/NumberField";
import { inputClass } from "@/components/PaperControls";
import { Tags } from "@/components/Tags";
import { TextButton, textButtonClass } from "@/components/TextButton";
import { entryPath } from "@/utils/archive/entries";
import { archiveKeyOf, readNumber, readText } from "@/utils/archive/entries";
import { creatureAttacks } from "@/utils/archive/creatureRolls";
import { withCampaign } from "@/utils/campaigns/scope";
import { elementLabel } from "@/utils/ordem/skills";
import {
  MAX_CONDITION_ROUNDS,
  MAX_TOKEN_CONDITIONS,
  MAX_TOKEN_HP,
} from "@/utils/tabletop/model/limits";
import { plural } from "@/utils/format";
import { NO_SHEETS, poolOf } from "@/utils/tabletop/model/linkedVitals";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import type { DrawerFact } from "@/utils/tabletop/shell/tokenDrawer";
import type { Creature } from "@/types/archive";
import type { CreatureLinks, ResourcePool, SheetLinks } from "@/types/editor";
import type { TabletopScene, TokenEntity } from "@/types/tabletop";
import { AmountForm } from "./AmountForm";
import { LinkedSheetView, OpenSheetLink } from "./LinkedSheetPanel";
import { PanelBand } from "./PanelBand";
import styles from "@/styles/tabletop.module.scss";

import type { TokenVariantControls } from "@/hooks/tabletop/useTokenVariants";
import { TokenVariants } from "./TokenVariants";

interface TokenSheetTabProps {
  variants?: TokenVariantControls;
  scene: TabletopScene;
  token: TokenEntity;
  edit: EditDocument;
  patch: (values: Partial<TokenEntity>) => void;
  onAddToInitiative: (tokens: TokenEntity[]) => void;
  links?: SheetLinks;
  creatureLinks?: CreatureLinks;
}

interface PoolRowProps {
  label: string;
  pool: TokenEntity["hp"];
  onCommit: (pool: TokenEntity["hp"]) => void;
}

const POOLS: readonly { key: ResourcePool; label: string }[] = [
  { key: "hp", label: "PV" },
  { key: "pe", label: "PE" },
  { key: "san", label: "SAN" },
  { key: "pd", label: "PD" },
];

const CREATURE_POOLS = POOLS.filter(({ key }) => key === "hp");

const CREATURE_NOTE = "Criatura do bestiário. A vida é só deste token.";
const TOKEN_NOTE = "Token sem ficha. A vida e as condições ficam só na mesa.";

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
    <div className={styles.panelPool}>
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
  pools,
}: Pick<TokenSheetTabProps, "token" | "patch"> & { pools: typeof POOLS }) {
  return (
    <section className={styles.panelSection} aria-label="Recursos">
      <h3 className={styles.panelSectionTitle}>Recursos</h3>
      {pools.map(({ key, label }) => (
        <PoolRow
          key={key}
          label={label}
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
    <section className={styles.panelSection} aria-label="Condições">
      <h3 className={styles.panelSectionTitle}>Condições</h3>
      {conditions.length > 0 && (
        <Tags
          label="Condições do token"
          items={conditions.map((condition) => {
            const left = rounds?.[condition];
            return {
              label: left ? `${condition} · ${plural(left, "rodada", "rodadas")}` : condition,
              onRemove: () =>
                patch({
                  conditions: conditions.filter((entry) => entry !== condition),
                  conditionRounds: withoutKey(rounds, condition),
                }),
            };
          })}
        />
      )}
      <form className={styles.panelInline} onSubmit={add}>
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
          aria-label="Dura quantas rodadas (vazio para não acabar sozinha)"
          placeholder="Rodadas"
          className={inputClass}
        />
        <button
          type="submit"
          className={`${styles.panelInk} pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']`}
        >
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
  variants,
}: TokenSheetTabProps) {
  const hp = poolOf(token, links?.sheets ?? NO_SHEETS, "hp");
  const creature = token.creatureId ? creatureLinks?.creatures.get(token.creatureId) : undefined;
  const damage = hp && (
    <section className={styles.panelSection} aria-label="Dano ou cura">
      <h3 className={styles.panelSectionTitle}>Dano ou cura</h3>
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
          image={token.imageDataUrl}
          damage={damage}
        />
      ) : (
        <>
          <PanelBand
            name={token.name}
            showName={false}
            image={token.imageDataUrl}
            facts={creatureFacts(creature)}
            note={token.creatureId ? CREATURE_NOTE : TOKEN_NOTE}
          />
          <OwnPools token={token} patch={patch} pools={token.creatureId ? CREATURE_POOLS : POOLS} />
          {damage}
          {creature && creatureLinks && (
            <AttackList attacks={creatureAttacks(creature.data)} onRoll={creatureLinks.onRoll} />
          )}
          <OwnConditions token={token} patch={patch} />
        </>
      )}
      {variants && <TokenVariants controls={variants} token={token} patch={patch} />}
      <div className={`${styles.panelActions} ${styles.panelSection}`}>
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
