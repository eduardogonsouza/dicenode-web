import { IconLock, IconMinus, IconPlus, IconX } from "@tabler/icons-react";
import type { CharacterRecord } from "@/types/character";
import type { TokenPatchMessage, TokenPool } from "@/types/live";
import type { TokenEntity } from "@/types/tabletop";
import { ConditionName } from "@/components/ConditionName";
import { TOKEN_POOLS } from "@/utils/live/protocol";
import { MIN_TOKEN_SIZE } from "@/utils/live/projection";
import { MAX_TOKEN_SIZE } from "@/utils/tabletop/model/limits";
import { formatDecimal } from "@/utils/format";
import { LoadedSheet } from "./HandSheet";
import { StepButton } from "./StepButton";

type TokenChange = Omit<TokenPatchMessage, "type" | "sceneId" | "tokenId">;

const POOL_LABEL: Record<TokenPool, string> = { hp: "PV", pe: "PE", san: "SAN", pd: "PD" };
const STEPS = [-5, -1, 1, 5] as const;

interface TokenCardProps {
  token: TokenEntity;
  cellSize: number;
  controlled: boolean;
  allowed: boolean;
  characters: CharacterRecord[] | undefined;
  onChange: (change: TokenChange) => void;
  onClose: () => void;
}

function stepLabel(step: number) {
  return step > 0 ? `+${step}` : `−${Math.abs(step)}`;
}

function PoolLine({
  label,
  named,
  pool,
  least,
  onStep,
}: {
  label: string;
  named?: boolean;
  pool: { current: number; max: number };
  least: number;
  onStep: false | ((delta: number) => void);
}) {
  return (
    <li
      className="grid not-data-named:grid-cols-[44px_auto_minmax(0,1fr)] data-named:grid-cols-[minmax(0,1fr)_auto] items-center gap-2 min-h-11 border-b border-line"
      data-named={named || undefined}
    >
      <span className="min-w-0 wrap-anywhere [font:600_var(--text-xs)/1_var(--font-sans)]">
        {label}
      </span>
      <span
        className="[font:400_var(--text-pool)/1_var(--font-stencil)] whitespace-nowrap [&_small]:text-[length:var(--text-lg)] [&_small]:text-muted"
        aria-live="polite"
      >
        {pool.current}
        <small>/{pool.max}</small>
      </span>
      {onStep && (
        <span className="flex justify-end gap-1 in-data-named:col-span-full in-data-named:pb-2">
          {STEPS.map((step) => (
            <StepButton
              key={step}
              aria-label={`${stepLabel(step)} ${label}`}
              disabled={
                (step < 0 && pool.current <= least) || (step > 0 && pool.current >= pool.max)
              }
              onClick={() => onStep(step)}
            >
              {stepLabel(step)}
            </StepButton>
          ))}
        </span>
      )}
    </li>
  );
}

export function TokenCard({
  token,
  cellSize,
  controlled,
  allowed,
  characters,
  onChange,
  onClose,
}: TokenCardProps) {
  const playable = controlled && allowed;
  const sheet = token.characterId
    ? characters?.find((character) => character.id === token.characterId)
    : undefined;
  const pools = TOKEN_POOLS.flatMap((key) => {
    const pool = token[key];
    return pool ? [{ key, pool }] : [];
  });
  const bars = token.bars ?? [];
  const poolsEditable = playable && !token.characterId;
  const sizeStep = Math.max(MIN_TOKEN_SIZE, cellSize / 2);
  const cells = token.size / Math.max(1, cellSize);

  const note = !controlled
    ? "Este token não é seu, então você só pode olhar."
    : !allowed
      ? "O mestre travou os tokens dos jogadores agora."
      : token.locked
        ? "Travado pelo mestre: dá para mudar a vida, mas não mover nem mudar o tamanho."
        : "Arraste o token no mapa para mover.";

  return (
    <section
      className="absolute z-3 right-3 bottom-3 grid gap-2.5 w-[min(380px,calc(100%-24px))] max-h-[calc(100%-80px)] pt-3.5 px-4 pb-4 overflow-y-auto overscroll-contain text-text bg-surface shadow-md max-md:inset-x-0 max-md:bottom-0 max-md:w-auto max-md:max-h-[62%] max-md:pb-[max(16px,env(safe-area-inset-bottom))] max-md:shadow-[0_-10px_30px_rgb(0_0_0/0.45)]"
      aria-label={`Token ${token.name}`}
    >
      <header className="sticky -top-3.5 z-1 pt-2.5 -mt-2.5 bg-surface grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 pb-2 border-b border-line [&_h2]:m-0 [&_h2]:truncate [&_h2]:[font:800_var(--text-display-md)/1.2_var(--font-sans)]">
        <span
          className="size-4 border-2 border-line-strong rounded-full"
          style={{ background: token.color }}
          aria-hidden
        />
        <h2>{token.name}</h2>
        <button
          type="button"
          className="grid place-items-center size-11 text-text bg-transparent hover:bg-hover border border-line-strong rounded-sm cursor-pointer [&_svg]:size-5 focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
          aria-label="Fechar os detalhes do token"
          onClick={onClose}
        >
          <IconX aria-hidden="true" />
        </button>
      </header>
      <p className="flex items-center gap-1.5 m-0 [font:400_var(--text-sm)/1.5_var(--font-sans)] text-muted [&_svg]:flex-none [&_svg]:size-4">
        {controlled && (!allowed || token.locked) && <IconLock aria-hidden="true" />}
        {note}
      </p>

      {sheet ? (
        <LoadedSheet characterId={sheet.id} switcher={null} />
      ) : (
        (pools.length > 0 || bars.length > 0) && (
          <ul className="grid gap-2 m-0 p-0 list-none">
            {pools.map(({ key, pool }) => (
              <PoolLine
                key={key}
                label={POOL_LABEL[key]}
                pool={pool}
                least={-pool.max}
                onStep={poolsEditable && ((delta) => onChange({ pool: key, delta }))}
              />
            ))}
            {bars.map((bar) => (
              <PoolLine
                key={bar.id}
                named
                label={bar.name}
                pool={bar}
                least={0}
                onStep={poolsEditable && ((delta) => onChange({ bar: bar.id, delta }))}
              />
            ))}
          </ul>
        )
      )}

      {token.conditions && token.conditions.length > 0 && (
        <ul
          className="flex flex-wrap gap-1.5 m-0 p-0 list-none [&_li]:py-[3px] [&_li]:px-2 [&_li]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_li]:border [&_li]:border-line-strong"
          aria-label="Condições"
        >
          {token.conditions.map((condition) => (
            <li key={condition}>
              <ConditionName name={condition} />
            </li>
          ))}
        </ul>
      )}

      {playable && !token.locked && (
        <div
          data-size
          className="grid grid-cols-[44px_auto_minmax(0,1fr)] items-center gap-2 min-h-11 border-b border-line data-size:grid-cols-[auto_auto_minmax(0,1fr)]"
        >
          <span className="[font:600_var(--text-xs)/1_var(--font-sans)]">Tamanho</span>
          <span className="[font:700_var(--text-md)/1.2_var(--font-sans)] whitespace-nowrap">
            {formatDecimal(cells)} {cells === 1 ? "quadro" : "quadros"}
          </span>
          <span className="flex justify-end gap-1">
            <StepButton
              aria-label="Diminuir o token"
              disabled={token.size <= MIN_TOKEN_SIZE}
              onClick={() => onChange({ sizeDelta: -sizeStep })}
            >
              <IconMinus aria-hidden="true" />
            </StepButton>
            <StepButton
              aria-label="Aumentar o token"
              disabled={token.size >= MAX_TOKEN_SIZE}
              onClick={() => onChange({ sizeDelta: sizeStep })}
            >
              <IconPlus aria-hidden="true" />
            </StepButton>
          </span>
        </div>
      )}
    </section>
  );
}
