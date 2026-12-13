import { IconLock, IconMinus, IconPlus, IconX } from "@tabler/icons-react";
import type { CharacterRecord } from "@/types/character";
import type { TokenPatchMessage, TokenPool } from "@/types/live";
import type { TokenEntity } from "@/types/tabletop";
import { TOKEN_POOLS } from "@/utils/live/protocol";
import { MIN_TOKEN_SIZE } from "@/utils/live/projection";
import { MAX_TOKEN_SIZE } from "@/utils/tabletop/model/limits";
import { formatDecimal } from "@/utils/format";
import { LoadedSheet } from "./HandSheet";
import styles from "@/styles/live.module.scss";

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
    ? "Você só vê este token."
    : !allowed
      ? "O mestre travou os tokens dos jogadores agora."
      : token.locked
        ? "Travado pelo mestre: dá para mudar a vida, mas não mover nem mudar o tamanho."
        : "Arraste o token no mapa para mover.";

  return (
    <section
      className={`${styles.tokenCard} max-md:inset-x-0 max-md:bottom-0 max-md:w-auto max-md:max-h-[62%] max-md:pb-[max(16px,env(safe-area-inset-bottom))] max-md:shadow-[0_-10px_30px_rgb(0_0_0/0.45)]`}
      aria-label={`Token ${token.name}`}
    >
      <header className={styles.tokenCardHead}>
        <span className={styles.tokenCardSwatch} style={{ background: token.color }} aria-hidden />
        <h2>{token.name}</h2>
        <button
          type="button"
          className={styles.tokenCardClose}
          aria-label="Fechar o token"
          onClick={onClose}
        >
          <IconX aria-hidden="true" />
        </button>
      </header>
      <p className={styles.tokenCardNote}>
        {controlled && (!allowed || token.locked) && <IconLock aria-hidden="true" />}
        {note}
      </p>

      {sheet ? (
        <LoadedSheet characterId={sheet.id} switcher={null} />
      ) : (
        pools.length > 0 && (
          <ul className={styles.tokenCardPools}>
            {pools.map(({ key, pool }) => (
              <li key={key} className={styles.tokenCardPool}>
                <span className={styles.tokenCardPoolLabel}>{POOL_LABEL[key]}</span>
                <span className={styles.tokenCardPoolValue} aria-live="polite">
                  {pool.current}
                  <small>/{pool.max}</small>
                </span>
                {poolsEditable && (
                  <span
                    className={`${styles.tokenCardSteps} max-md:[&_button]:min-w-11 max-md:[&_button]:h-11`}
                  >
                    {STEPS.map((step) => (
                      <button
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
        <ul className={styles.tokenCardConditions} aria-label="Condições">
          {token.conditions.map((condition) => (
            <li key={condition}>{condition}</li>
          ))}
        </ul>
      )}

      {playable && !token.locked && (
        <div className={styles.tokenCardSize}>
          <span className={styles.tokenCardPoolLabel}>Tamanho</span>
          <span className={styles.tokenCardSizeValue}>
            {formatDecimal(cells)} {cells === 1 ? "quadro" : "quadros"}
          </span>
          <span
            className={`${styles.tokenCardSteps} max-md:[&_button]:min-w-11 max-md:[&_button]:h-11`}
          >
            <button
              type="button"
              aria-label="Diminuir o token"
              disabled={token.size <= MIN_TOKEN_SIZE}
              onClick={() => onChange({ sizeDelta: -sizeStep })}
            >
              <IconMinus aria-hidden="true" />
            </button>
            <button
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
