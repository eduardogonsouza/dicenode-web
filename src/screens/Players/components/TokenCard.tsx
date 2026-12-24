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

const TOKEN_CARD =
  "absolute z-3 right-3 bottom-3 grid gap-2.5 w-[min(380px,calc(100%-24px))] max-h-[calc(100%-80px)] pt-3.5 px-4 pb-4 overflow-y-auto overscroll-contain text-text bg-surface shadow-md max-md:inset-x-0 max-md:bottom-0 max-md:w-auto max-md:max-h-[62%] max-md:pb-[max(16px,env(safe-area-inset-bottom))] max-md:shadow-[0_-10px_30px_rgb(0_0_0/0.45)]";
const TOKEN_CARD_HEAD =
  "sticky -top-3.5 z-1 pt-2.5 -mt-2.5 bg-surface grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 pb-2 border-b border-line [&_h2]:m-0 [&_h2]:truncate [&_h2]:[font:800_var(--text-display-md)/1.2_var(--font-sans)]";
const TOKEN_CARD_SWATCH = "size-4 border-2 border-line-strong rounded-full";
const TOKEN_CARD_CLOSE =
  "grid place-items-center size-10 text-text bg-transparent border border-line rounded-sm cursor-pointer [&_svg]:size-5 focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2";
const TOKEN_CARD_NOTE =
  "flex items-center gap-1.5 m-0 [font:400_var(--text-sm)/1.5_var(--font-sans)] text-muted [&_svg]:flex-none [&_svg]:size-4";
const TOKEN_CARD_POOLS = "grid gap-2 m-0 p-0 list-none";
const TOKEN_CARD_POOL =
  "grid grid-cols-[44px_auto_minmax(0,1fr)] items-center gap-2 min-h-11 border-b border-line data-size:grid-cols-[auto_auto_minmax(0,1fr)]";
const TOKEN_CARD_POOL_LABEL = "[font:600_var(--text-xs)/1_var(--font-sans)]";
const TOKEN_CARD_POOL_VALUE =
  "[font:400_var(--text-pool)/1_var(--font-stencil)] whitespace-nowrap [&_small]:text-[length:var(--text-lg)] [&_small]:text-muted";
const TOKEN_CARD_STEPS = "flex justify-end gap-1";
const TOKEN_STEP =
  "grid place-items-center min-w-10 h-10 py-0 px-1.5 [font:700_var(--text-md)/1_var(--font-sans)] text-on-brand bg-brand border-none cursor-pointer touch-manipulation [&_svg]:size-[18px] disabled:opacity-35 disabled:cursor-default focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 max-md:min-w-11 max-md:h-11";
const TOKEN_CARD_CONDITIONS =
  "flex flex-wrap gap-1.5 m-0 p-0 list-none [&_li]:py-[3px] [&_li]:px-2 [&_li]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_li]:border [&_li]:border-line-strong";
const TOKEN_CARD_SIZE_VALUE = "[font:700_var(--text-md)/1.2_var(--font-sans)] whitespace-nowrap";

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
    <section className={TOKEN_CARD} aria-label={`Token ${token.name}`}>
      <header className={TOKEN_CARD_HEAD}>
        <span className={TOKEN_CARD_SWATCH} style={{ background: token.color }} aria-hidden />
        <h2>{token.name}</h2>
        <button
          type="button"
          className={TOKEN_CARD_CLOSE}
          aria-label="Fechar os detalhes do token"
          onClick={onClose}
        >
          <IconX aria-hidden="true" />
        </button>
      </header>
      <p className={TOKEN_CARD_NOTE}>
        {controlled && (!allowed || token.locked) && <IconLock aria-hidden="true" />}
        {note}
      </p>

      {sheet ? (
        <LoadedSheet characterId={sheet.id} switcher={null} />
      ) : (
        pools.length > 0 && (
          <ul className={TOKEN_CARD_POOLS}>
            {pools.map(({ key, pool }) => (
              <li key={key} className={TOKEN_CARD_POOL}>
                <span className={TOKEN_CARD_POOL_LABEL}>{POOL_LABEL[key]}</span>
                <span className={TOKEN_CARD_POOL_VALUE} aria-live="polite">
                  {pool.current}
                  <small>/{pool.max}</small>
                </span>
                {poolsEditable && (
                  <span className={TOKEN_CARD_STEPS}>
                    {STEPS.map((step) => (
                      <button
                        className={TOKEN_STEP}
                        key={step}
                        type="button"
                        aria-label={`${stepLabel(step)} ${POOL_LABEL[key]}`}
                        disabled={
                          (step < 0 && pool.current <= -pool.max) ||
                          (step > 0 && pool.current >= pool.max)
                        }
                        onClick={() => onChange({ pool: key, delta: step })}
                      >
                        {stepLabel(step)}
                      </button>
                    ))}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )
      )}

      {token.conditions && token.conditions.length > 0 && (
        <ul className={TOKEN_CARD_CONDITIONS} aria-label="Condições">
          {token.conditions.map((condition) => (
            <li key={condition}>
              <ConditionName name={condition} />
            </li>
          ))}
        </ul>
      )}

      {playable && !token.locked && (
        <div data-size className={TOKEN_CARD_POOL}>
          <span className={TOKEN_CARD_POOL_LABEL}>Tamanho</span>
          <span className={TOKEN_CARD_SIZE_VALUE}>
            {formatDecimal(cells)} {cells === 1 ? "quadro" : "quadros"}
          </span>
          <span className={TOKEN_CARD_STEPS}>
            <button
              className={TOKEN_STEP}
              type="button"
              aria-label="Diminuir o token"
              disabled={token.size <= MIN_TOKEN_SIZE}
              onClick={() => onChange({ sizeDelta: -sizeStep })}
            >
              <IconMinus aria-hidden="true" />
            </button>
            <button
              className={TOKEN_STEP}
              type="button"
              aria-label="Aumentar o token"
              disabled={token.size >= MAX_TOKEN_SIZE}
              onClick={() => onChange({ sizeDelta: sizeStep })}
            >
              <IconPlus aria-hidden="true" />
            </button>
          </span>
        </div>
      )}
    </section>
  );
}
