import { IconAdjustmentsHorizontal, IconEye, IconEyeOff, IconId, IconX } from "@tabler/icons-react";
import { Link } from "react-router";
import { AttackList } from "@/components/AttackList";
import { Button, buttonClass } from "@/components/Button";
import { damageTokens } from "@/components/damageTokens";
import { IconButton } from "@/components/IconButton";
import { OptionsMenu } from "@/components/OptionsMenu";
import type { Creature } from "@/types/archive";
import type { CreatureLinks, EditorAction, LinkedSheet, SheetLinks } from "@/types/editor";
import type { TokenEntity } from "@/types/tabletop";
import { creatureAttacks } from "@/utils/archive/creatureRolls";
import { readNumber } from "@/utils/archive/entries";
import { defense } from "@/utils/characters/defenses";
import { sameText } from "@/utils/search";
import { MAX_TOKEN_CONDITIONS } from "@/utils/tabletop/model/limits";
import { poolOf, sheetOf } from "@/utils/tabletop/model/linkedVitals";
import { withoutCondition } from "@/utils/tabletop/model/tokenConditions";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";

interface TokenQuickCardProps {
  token: TokenEntity;
  sceneId: string;
  edit: EditDocument;
  links: SheetLinks;
  creature?: Creature;
  onPatch: (values: Partial<TokenEntity>) => void;
  onRoll: CreatureLinks["onRoll"];
  onAction: (action: EditorAction) => void;
  onAddToInitiative: () => void;
  onMore: () => void;
  onClose: () => void;
}

const COMMON_CONDITIONS = ["Abalado", "Caído", "Sangrando", "Agarrado"];

function factsOf(sheet: LinkedSheet | undefined, creature: Creature | undefined) {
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
  onStep,
}: {
  pool: NonNullable<TokenEntity["hp"]>;
  onStep: (step: number) => void;
}) {
  const step = (amount: number) => (
    <Button
      className="px-2.5 tabular-nums"
      aria-label={
        amount < 0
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
      <div className="flex items-center gap-1.5" role="group" aria-label="Pontos de vida">
        {step(-5)}
        {step(-1)}
        <span className="flex-1 min-w-0 text-center whitespace-nowrap">
          <b className="[font-family:var(--font-stencil)] text-[length:var(--text-2xl)] font-normal leading-none tabular-nums">
            {pool.current}
          </b>
          <span className="text-[length:var(--text-sm)] text-muted">/{pool.max} PV</span>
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

function sheetConditions(sheet: LinkedSheet, links: SheetLinks) {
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
  token,
  sceneId,
  edit,
  links,
  creature,
  onPatch,
  onRoll,
  onAction,
  onAddToInitiative,
  onMore,
  onClose,
}: TokenQuickCardProps) {
  const sheet = sheetOf(token, links.sheets);
  const pool = poolOf(token, links.sheets, "hp");
  const facts = factsOf(sheet, creature);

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
      onPatch(withoutCondition(token, id));
    } else if (conditions.length < MAX_TOKEN_CONDITIONS) {
      onPatch({ conditions: [...conditions, id] });
    }
  };

  return (
    <section
      className="grid grid-cols-[minmax(0,1fr)] gap-3 p-3.5 max-h-[min(560px,calc(100dvh-140px))] in-data-compact:max-h-[min(46dvh,420px)] landscape:in-data-compact:max-h-[calc(100dvh-210px)] landscape:in-data-compact:min-h-32 overflow-y-auto overscroll-contain text-text bg-surface border border-line-strong rounded-lg shadow-lg"
      aria-label={`Cartão de ${token.name}`}
    >
      <header className="flex items-start gap-1.5">
        <div className="flex-1 min-w-0">
          <h2 className="m-0 truncate [font:700_var(--text-lg)/1.3_var(--font-sans)]">
            {token.name}
          </h2>
          {facts && <p className="m-0 truncate text-[length:var(--text-sm)] text-muted">{facts}</p>}
        </div>
        <OptionsMenu
          square
          label={`Opções de ${token.name}`}
          options={[
            { label: "Pôr na ordem de ação", onSelect: onAddToInitiative },
            {
              label: token.locked ? "Destravar" : "Travar no lugar",
              onSelect: () => onAction({ type: "toggleLock" }),
            },
            { label: "Girar", onSelect: () => onAction({ type: "rotate", degrees: 45 }) },
            { label: "Espelhar", onSelect: () => onAction({ type: "mirror", axis: "mirrorX" }) },
            {
              label: "Virar de ponta-cabeça",
              onSelect: () => onAction({ type: "mirror", axis: "mirrorY" }),
            },
            { label: "Apagar", onSelect: () => onAction({ type: "delete" }), danger: true },
          ]}
        />
        <IconButton label="Fechar o cartão" onClick={onClose}>
          <IconX aria-hidden="true" />
        </IconButton>
      </header>
      {pool && (
        <HitPoints
          pool={pool}
          onStep={(step) =>
            damageTokens(
              { sceneId, tokens: [token], edit, links },
              step < 0 ? Math.min(-step, pool.current) : -step,
            )
          }
        />
      )}
      {sheet ? (
        <AttackList attacks={sheet.data.attacks} data={sheet.data} onRoll={onRoll} />
      ) : (
        creature && <AttackList attacks={creatureAttacks(creature.data)} onRoll={onRoll} />
      )}
      {(sheet || !token.characterId) && (
        <ConditionChips
          options={sheet ? sheetConditions(sheet, links) : ownConditions(token)}
          onToggle={toggleCondition}
        />
      )}
      <div className="flex flex-wrap gap-1.5 *:flex-1 *:px-2.5">
        <Button onClick={() => onAction({ type: "toggleVisible" })}>
          {token.visible ? <IconEyeOff aria-hidden="true" /> : <IconEye aria-hidden="true" />}
          {token.visible ? "Esconder dos jogadores" : "Mostrar aos jogadores"}
        </Button>
        {token.characterId && (
          <Link
            to={`/fichas/${token.characterId}`}
            target="_blank"
            rel="noreferrer"
            className={buttonClass("secondary")}
          >
            <IconId aria-hidden="true" />
            Abrir a ficha
          </Link>
        )}
        <Button tone="ghost" onClick={onMore}>
          <IconAdjustmentsHorizontal aria-hidden="true" />
          Mais opções
        </Button>
      </div>
    </section>
  );
}
