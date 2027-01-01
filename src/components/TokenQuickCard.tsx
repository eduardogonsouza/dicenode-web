import { IconX } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { AttackList, type LastAttackRoll } from "@/components/AttackList";
import { RollPills } from "@/components/BlockPieces";
import { Button } from "@/components/Button";
import { ConditionName } from "@/components/ConditionName";
import { ConditionPick } from "@/components/ConditionPick";
import { damageTokens } from "@/components/damageTokens";
import { IconButton } from "@/components/IconButton";
import { Choice } from "@/components/PaperControls";
import { TokenActions } from "@/components/TokenActions";
import { TokenSettingsTab } from "@/components/TokenSettingsTab";
import { TokenSheetTab } from "@/components/TokenSheetTab";
import { RollReadout } from "@/screens/Archive/components/RollReadout";
import type { Creature } from "@/types/archive";
import type { RollRequest, RollResult } from "@/types/dice";
import type {
  CreatureLinks,
  EditorAction,
  LinkedSheet,
  SheetLinks,
  TokenOwner,
} from "@/types/editor";
import type { TabletopScene, TokenBar, TokenEntity } from "@/types/tabletop";
import { creatureAttacks } from "@/utils/archive/creatureRolls";
import { readNumber } from "@/utils/archive/entries";
import { defense } from "@/utils/characters/defenses";
import { createId } from "@/utils/id";
import { sameText } from "@/utils/search";
import { MAX_SHEET_CONDITIONS, normalizeBlockSheet } from "@/utils/systems/blockSheet";
import { isOrdem, systemOf } from "@/utils/systems/systems";
import { createPatchTokenCommand } from "@/utils/tabletop/model/commands";
import { duplicateToken } from "@/utils/tabletop/model/entities";
import { MAX_TOKEN_CONDITIONS } from "@/utils/tabletop/model/limits";
import { barsOf, poolOf, sheetOf } from "@/utils/tabletop/model/linkedVitals";
import { withoutCondition } from "@/utils/tabletop/model/tokenConditions";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";

export type TokenTab = "quick" | "sheet" | "settings";

type CharacterLinkedSheet = Exclude<LinkedSheet, { kind: "blocks" }>;

interface TokenQuickCardProps {
  scene: TabletopScene;
  token: TokenEntity;
  edit: EditDocument;
  links: SheetLinks;
  creatureLinks?: CreatureLinks;
  owners?: TokenOwner[];
  image: string | null;
  variants: ReactNode;
  tab: TokenTab;
  onTabChange: (tab: TokenTab) => void;
  onRoll: (request: RollRequest, damageText?: string) => RollResult;
  onAction: (action: EditorAction) => void;
  onAddToInitiative: (tokens: TokenEntity[]) => void;
  onClose: () => void;
}

const TABS = [
  { value: "quick", label: "Rápido" },
  { value: "sheet", label: "Ficha" },
  { value: "settings", label: "Ajustes" },
] as const;

const COMMON_CONDITIONS = ["Abalado", "Caído", "Sangrando", "Agarrado"];

function factsOf(sheet: LinkedSheet | undefined, creature: Creature | undefined) {
  if (sheet?.kind === "blocks") return sheet.player ?? "";
  if (sheet) {
    return [`Defesa ${defense(sheet.data)}`, sheet.player].filter(Boolean).join(" · ");
  }
  const defesa = creature ? readNumber(creature.data, "defesa") : null;
  const vd = creature ? readNumber(creature.data, "vd") : null;
  return [defesa !== null && `Defesa ${defesa}`, vd !== null && `VD ${vd}`]
    .filter(Boolean)
    .join(" · ");
}

function HitPoints({
  pool,
  name,
  onStep,
}: {
  pool: NonNullable<TokenEntity["hp"]>;
  name?: string;
  onStep: (step: number) => void;
}) {
  const step = (amount: number) => (
    <Button
      className="px-2.5 tabular-nums"
      aria-label={
        name
          ? `${amount < 0 ? "Tirar" : "Pôr"} ${Math.abs(amount)} de ${name}`
          : amount < 0
            ? `Tirar ${-amount} ${amount === -1 ? "ponto" : "pontos"} de vida`
            : `Pôr ${amount} ${amount === 1 ? "ponto" : "pontos"} de vida`
      }
      disabled={amount < 0 ? pool.current <= 0 : pool.current >= pool.max}
      onClick={() => onStep(amount)}
    >
      {amount < 0 ? `−${-amount}` : `+${amount}`}
    </Button>
  );
  return (
    <div className="grid gap-2">
      {name && (
        <span className="[font:600_var(--text-sm)/1.2_var(--font-sans)] wrap-anywhere">{name}</span>
      )}
      <div className="flex items-center gap-1.5" role="group" aria-label={name ?? "Pontos de vida"}>
        {step(-5)}
        {step(-1)}
        <span className="flex-1 min-w-0 text-center whitespace-nowrap">
          <b className="[font-family:var(--font-stencil)] text-[length:var(--text-2xl)] font-normal leading-none tabular-nums">
            {pool.current}
          </b>
          <span className="text-[length:var(--text-sm)] text-muted">
            /{pool.max}
            {!name && " PV"}
          </span>
        </span>
        {step(1)}
        {step(5)}
      </div>
      <span
        className="block h-2 p-px overflow-hidden bg-bg border border-line-strong rounded-full"
        aria-hidden="true"
      >
        <span
          className="block h-full bg-text rounded-full"
          style={{
            width: `${pool.max > 0 ? Math.max(0, Math.min(100, (pool.current / pool.max) * 100)) : 0}%`,
          }}
        />
      </span>
    </div>
  );
}

function ConditionChips({
  options,
  onToggle,
}: {
  options: readonly { id: string; label: string; active: boolean }[];
  onToggle: (id: string, active: boolean) => void;
}) {
  if (options.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Condições">
      {options.map(({ id, label, active }) => (
        <button
          key={id}
          type="button"
          className="min-h-8 px-[11px] pointer-coarse:min-h-11 [font:600_var(--text-sm)/1.2_var(--font-sans)] text-muted bg-bg border border-line-strong rounded-full cursor-pointer hover:border-muted hover:text-text aria-pressed:text-text aria-pressed:bg-brand-soft aria-pressed:border-brand focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
          aria-pressed={active}
          onClick={() => onToggle(id, active)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function PickedConditions({
  active,
  limit,
  onToggle,
}: {
  active: readonly string[];
  limit: number;
  onToggle: (name: string, active: boolean) => void;
}) {
  return (
    <div className="grid gap-2">
      {active.length > 0 && (
        <ul className="flex flex-wrap gap-1.5 m-0 p-0 list-none" aria-label="Condições">
          {active.map((name) => (
            <li
              key={name}
              className="inline-flex items-center gap-1 min-w-0 min-h-8 pl-[11px] pointer-coarse:min-h-11 [font:600_var(--text-sm)/1.2_var(--font-sans)] text-text bg-brand-soft border border-brand rounded-full wrap-anywhere"
            >
              <ConditionName name={name} />
              <IconButton
                label={`Tirar ${name}`}
                className="size-8 pointer-coarse:size-11 bg-transparent border-transparent rounded-full"
                onClick={() => onToggle(name, true)}
              >
                <IconX aria-hidden="true" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      <ConditionPick active={active} limit={limit} onPick={(name) => onToggle(name, false)} />
    </div>
  );
}

function sheetConditions(sheet: CharacterLinkedSheet, links: SheetLinks) {
  const common = COMMON_CONDITIONS.flatMap(
    (name) => links.catalog.conditions.find((entry) => sameText(entry.name, name))?.id ?? [],
  );
  return [...new Set([...common, ...sheet.data.conditions])].map((id) => ({
    id,
    label: links.catalog.findCondition(id)?.name ?? id,
    active: sheet.data.conditions.includes(id),
  }));
}

function ownConditions(token: TokenEntity) {
  const active = token.conditions ?? [];
  const common = COMMON_CONDITIONS.filter((name) => !active.some((entry) => sameText(entry, name)));
  return [
    ...active.map((name) => ({ id: name, label: name, active: true })),
    ...common.map((name) => ({ id: name, label: name, active: false })),
  ];
}

export function TokenQuickCard({
  scene,
  token,
  edit,
  links,
  creatureLinks,
  owners,
  image,
  variants,
  tab,
  onTabChange,
  onRoll,
  onAction,
  onAddToInitiative,
  onClose,
}: TokenQuickCardProps) {
  const [lastAttack, setLastAttack] = useState<LastAttackRoll | null>(null);
  const rollAttack = (request: RollRequest, damageText?: string, attackId?: string) =>
    setLastAttack({ attackId, roll: onRoll(request, damageText) });
  const creature = token.creatureId ? creatureLinks?.creatures.get(token.creatureId) : undefined;
  const sheet = sheetOf(token, links.sheets);
  const pool = poolOf(token, links.sheets, "hp");
  const bars = barsOf(token, links.sheets);
  const facts = factsOf(sheet, creature);
  const rolls =
    sheet?.kind === "blocks"
      ? sheet.data.rolls
      : creature && !isOrdem(creature.system)
        ? normalizeBlockSheet(creature.data).data.rolls
        : null;
  const patch = (values: Partial<TokenEntity>) =>
    edit((document) => createPatchTokenCommand(document, scene.id, token.id, values));

  const stepBar = (bar: TokenBar, step: number) => {
    if (bar.id === bars[0]?.id) {
      damageTokens({ sceneId: scene.id, tokens: [token], edit, links }, -step);
    } else if (token.characterId) {
      links.vitals.push(token.characterId, { bars: { [bar.id]: step } });
    } else {
      const current = Math.max(0, Math.min(bar.max, bar.current + step));
      patch({ bars: bars.map((entry) => (entry.id === bar.id ? { ...bar, current } : entry)) });
    }
  };

  const toggleCondition = (id: string, active: boolean) => {
    if (token.characterId) {
      links.vitals.push(
        token.characterId,
        active ? { removeConditions: [id] } : { addConditions: [id] },
      );
      return;
    }
    const conditions = token.conditions ?? [];
    if (active) {
      patch(withoutCondition(token, id));
    } else if (conditions.length < MAX_TOKEN_CONDITIONS) {
      patch({ conditions: [...conditions, id] });
    }
  };

  const conditionsOf = () => {
    if (sheet?.kind === "blocks") {
      return (
        <PickedConditions
          active={sheet.data.conditions}
          limit={MAX_SHEET_CONDITIONS}
          onToggle={toggleCondition}
        />
      );
    }
    if (sheet || (!token.characterId && systemOf(links.system)?.fixedPools)) {
      return (
        <ConditionChips
          options={sheet ? sheetConditions(sheet, links) : ownConditions(token)}
          onToggle={toggleCondition}
        />
      );
    }
    return (
      !token.characterId && (
        <PickedConditions
          active={token.conditions ?? []}
          limit={MAX_TOKEN_CONDITIONS}
          onToggle={toggleCondition}
        />
      )
    );
  };

  const panels: Record<TokenTab, () => ReactNode> = {
    quick: () => (
      <>
        {bars.map((bar) => (
          <HitPoints
            key={bar.id}
            pool={bar}
            name={bar.name}
            onStep={(step) => stepBar(bar, step)}
          />
        ))}
        {pool && bars.length === 0 && (
          <HitPoints
            pool={pool}
            onStep={(step) =>
              damageTokens(
                { sceneId: scene.id, tokens: [token], edit, links },
                step < 0 ? Math.min(-step, pool.current) : -step,
              )
            }
          />
        )}
        <TokenActions
          token={token}
          onAction={onAction}
          onAddToInitiative={() => onAddToInitiative([token])}
          onDuplicate={() =>
            edit((document) => duplicateToken(document, scene.id, token.id, createId("token")))
          }
        />
        {rolls ? (
          <>
            <RollPills rolls={rolls} onRoll={rollAttack} />
            {lastAttack && <RollReadout roll={lastAttack.roll} className="py-2 px-3 rounded-md" />}
          </>
        ) : sheet && sheet.kind !== "blocks" ? (
          <AttackList
            attacks={sheet.data.attacks}
            data={sheet.data}
            last={lastAttack}
            onRoll={rollAttack}
          />
        ) : (
          creature && (
            <AttackList
              attacks={creatureAttacks(creature.data)}
              last={lastAttack}
              onRoll={rollAttack}
            />
          )
        )}
        {conditionsOf()}
      </>
    ),
    sheet: () => (
      <div className="grid grid-cols-[minmax(0,1fr)] gap-1">
        <TokenSheetTab
          scene={scene}
          token={token}
          edit={edit}
          patch={patch}
          links={links}
          creatureLinks={creatureLinks}
          image={image}
        />
      </div>
    ),
    settings: () => (
      <TokenSettingsTab
        scene={scene}
        token={token}
        edit={edit}
        patch={patch}
        owners={owners}
        variants={variants}
      />
    ),
  };

  return (
    <section
      className="flex flex-col max-h-[min(600px,calc(100dvh-164px))] in-data-compact:max-h-[min(46dvh,420px)] landscape:in-data-compact:max-h-[calc(100dvh-210px)] landscape:in-data-compact:min-h-32 overflow-hidden landscape:in-data-compact:overflow-y-auto overscroll-contain text-text bg-surface border border-line-strong rounded-lg shadow-lg"
      aria-label={`Cartão de ${token.name}`}
    >
      <header className="flex flex-none items-start gap-1.5 pt-3.5 px-3.5">
        <div className="flex-1 min-w-0">
          <h2 className="m-0 truncate [font:700_var(--text-lg)/1.3_var(--font-sans)]">
            {token.name}
          </h2>
          {facts && <p className="m-0 truncate text-[length:var(--text-sm)] text-muted">{facts}</p>}
        </div>
        <IconButton label="Fechar o cartão" onClick={onClose}>
          <IconX aria-hidden="true" />
        </IconButton>
      </header>
      <div className="flex-none py-3 px-3.5">
        <Choice
          label="O que mostrar do token"
          value={tab}
          options={TABS}
          onChange={onTabChange}
          wide
        />
      </div>
      <div
        key={tab}
        className="grid grid-cols-[minmax(0,1fr)] content-start gap-3 min-h-0 pb-3.5 px-3.5 landscape:in-data-compact:flex-none not-landscape:overflow-y-auto not-in-data-compact:overflow-y-auto overscroll-contain [scrollbar-width:thin] [scrollbar-color:var(--line-strong)_transparent]"
      >
        {panels[tab]()}
      </div>
    </section>
  );
}
