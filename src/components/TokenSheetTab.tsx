import { IconBook, IconX } from "@tabler/icons-react";
import type { FormEvent } from "react";
import { Link } from "react-router";
import { ConditionName } from "@/components/ConditionName";
import { IconButton } from "@/components/IconButton";
import { Tags } from "@/components/Tags";
import { textButtonClass } from "@/components/TextButton";
import { useCampaignBestiary } from "@/hooks/campaigns/bestiary/queries";
import { entryPath } from "@/utils/archive/entries";
import { archiveKeyOf, readNumber, readText } from "@/utils/archive/entries";
import { campaignVitals } from "@/utils/campaigns/resource";
import { withCampaign } from "@/utils/campaigns/scope";
import { vitalNames, type VitalKey } from "@/utils/characters/sheet";
import { elementLabel } from "@/utils/ordem/skills";
import {
  MAX_CONDITION_ROUNDS,
  MAX_TOKEN_BARS,
  MAX_TOKEN_CONDITIONS,
  MAX_TOKEN_HP,
} from "@/utils/tabletop/model/limits";
import { plural } from "@/utils/format";
import { NO_SHEETS, poolOf, poolsFor } from "@/utils/tabletop/model/linkedVitals";
import { createId } from "@/utils/id";
import { DEFAULT_SYSTEM, isOrdem, systemOf } from "@/utils/systems/systems";
import { withoutCondition } from "@/utils/tabletop/model/tokenConditions";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import type { DrawerFact } from "@/utils/tabletop/shell/tokenDrawer";
import type { Creature } from "@/types/archive";
import type { CreatureLinks, ResourcePool, SheetLinks } from "@/types/editor";
import type { TabletopScene, TokenBar, TokenEntity } from "@/types/tabletop";
import { AmountForm } from "./AmountForm";
import { LinkedSheetView } from "./LinkedSheetPanel";
import { PanelBand } from "./PanelBand";
import { PanelButton } from "@/components/PanelButton";
import { PanelTitle } from "@/components/PanelText";
import { PaperInput, PaperNumber } from "@/components/PaperControls";

interface TokenSheetTabProps {
  scene: TabletopScene;
  token: TokenEntity;
  edit: EditDocument;
  patch: (values: Partial<TokenEntity>) => void;
  links?: SheetLinks;
  creatureLinks?: CreatureLinks;
  image?: string | null;
}

interface PoolRowProps {
  label: string;
  pool: TokenEntity["hp"];
  onCommit: (pool: TokenEntity["hp"]) => void;
}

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
    <div className="grid grid-cols-[38px_1fr_auto_1fr] items-center gap-1.5 [font:700_var(--text-sm)/1_var(--font-sans)] [&_span]:text-muted [&_span]:text-center">
      {label}
      <PaperNumber
        aria-label={`${label} atual`}
        value={pool?.current ?? 0}
        onCommit={(current) => commit(current, pool?.max ?? 0)}
      />
      <span>/</span>
      <PaperNumber
        aria-label={`${label} máximo`}
        value={pool?.max ?? 0}
        onCommit={(max) => commit(pool?.current ?? 0, max)}
      />
    </div>
  );
}

function creatureFacts(creature: Creature | undefined): DrawerFact[] {
  if (!creature || !isOrdem(creature.system)) {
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
    <section className="grid gap-1 mt-2.5" aria-label={title}>
      <PanelTitle>{title}</PanelTitle>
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

function OwnBars({ token, patch }: Pick<TokenSheetTabProps, "token" | "patch">) {
  const bars = token.bars ?? (token.hp ? [{ id: "vida", name: "Vida", ...token.hp }] : []);
  const save = (next: TokenBar[]) => patch({ bars: next.length ? next : undefined, hp: undefined });
  const change = (id: string, values: Partial<TokenBar>) =>
    save(bars.map((bar) => (bar.id === id ? { ...bar, ...values } : bar)));
  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("bar");
    if (!(field instanceof HTMLInputElement)) return;
    const name = field.value.trim().slice(0, 40);
    field.value = "";
    if (name) save([...bars, { id: createId("bar"), name, current: 10, max: 10 }]);
  };
  return (
    <section className="grid gap-2 mt-2.5" aria-label="Barras">
      <PanelTitle>Barras</PanelTitle>
      {bars.map(({ id, name, current, max }) => (
        <div
          key={id}
          className="grid grid-cols-[minmax(0,1fr)_74px_auto_74px_auto] items-center gap-1.5 [font:700_var(--text-sm)/1.2_var(--font-sans)]"
        >
          <span className="min-w-0 wrap-anywhere">{name}</span>
          <PaperNumber
            aria-label={`${name} atual`}
            value={current}
            min={0}
            max={max}
            onCommit={(value) => change(id, { current: value })}
          />
          <span className="text-muted">/</span>
          <PaperNumber
            aria-label={`${name} máximo`}
            value={max}
            min={1}
            max={MAX_TOKEN_HP}
            onCommit={(value) => change(id, { max: value, current: Math.min(current, value) })}
          />
          <IconButton
            label={`Remover ${name}`}
            onClick={() => save(bars.filter((bar) => bar.id !== id))}
          >
            <IconX aria-hidden="true" />
          </IconButton>
        </div>
      ))}
      {bars.length < MAX_TOKEN_BARS && (
        <form className="flex items-center gap-2 [&>input]:flex-1" onSubmit={add}>
          <PaperInput
            name="bar"
            aria-label="Nome da nova barra"
            placeholder="Vida, Mana, Fôlego…"
            maxLength={40}
          />
          <PanelButton type="submit">Criar</PanelButton>
        </form>
      )}
    </section>
  );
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
    <section className="grid gap-1 mt-2.5" aria-label="Condições">
      <PanelTitle>Condições</PanelTitle>
      {conditions.length > 0 && (
        <Tags
          label="Condições do token"
          items={conditions.map((condition) => {
            const left = rounds?.[condition];
            const label = left ? `${condition} · ${plural(left, "rodada", "rodadas")}` : condition;
            return {
              label,
              content: <ConditionName name={condition}>{label}</ConditionName>,
              onRemove: () => patch(withoutCondition(token, condition)),
            };
          })}
        />
      )}
      <form className="flex items-center gap-2 [&>input]:flex-1" onSubmit={add}>
        <PaperInput
          name="condition"
          aria-label="Nova condição"
          placeholder="Abalado, caído…"
          maxLength={40}
        />
        <PaperInput
          name="rounds"
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_CONDITION_ROUNDS}
          aria-label="Rodadas que a condição dura, ou vazio para não acabar sozinha"
          placeholder="Rodadas"
        />
        <PanelButton type="submit">Pôr</PanelButton>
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
  const bestiary = useCampaignBestiary(campaignId);
  const inCampaign = bestiary.data?.creatures.some(({ id }) => id === creature.id);
  return (
    <Link
      to={withCampaign(entryPath(archiveKeyOf(creature)), inCampaign ? campaignId : null)}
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
  links,
  creatureLinks,
  image = null,
}: TokenSheetTabProps) {
  const hp = poolOf(token, links?.sheets ?? NO_SHEETS, "hp");
  const creature = token.creatureId ? creatureLinks?.creatures.get(token.creatureId) : undefined;
  const damage = hp && (
    <section className="grid gap-1 mt-2.5" aria-label="Dano ou cura">
      <PanelTitle>Dano ou cura</PanelTitle>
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
          {token.bars || !systemOf(links?.system ?? DEFAULT_SYSTEM)?.fixedPools ? (
            <OwnBars token={token} patch={patch} />
          ) : (
            <OwnPools
              token={token}
              patch={patch}
              vitals={token.creatureId ? CREATURE_VITALS : campaignVitals(links?.resource ?? null)}
            />
          )}
          {damage}
          <OwnConditions token={token} patch={patch} />
        </>
      )}
      {creature && creatureLinks && (
        <OpenCreatureLink creature={creature} campaignId={creatureLinks.campaignId} />
      )}
    </>
  );
}
