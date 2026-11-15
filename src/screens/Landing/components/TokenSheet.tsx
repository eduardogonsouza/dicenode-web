import { PaperCard } from "@/components/PaperCard";
import type { ResourcePool } from "@/types/editor";
import type { TokenEntity } from "@/types/tabletop";
import styles from "@/styles/tabletop.module.scss";
import sheet from "@/styles/components.module.scss";

const POOLS: readonly { key: ResourcePool; label: string }[] = [
  { key: "hp", label: "PV" },
  { key: "pe", label: "PE" },
  { key: "san", label: "SAN" },
  { key: "pd", label: "PD" },
];

const cells = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

interface TokenSheetProps {
  token: TokenEntity | undefined;
  sceneHasTokens: boolean;
  number: number;
  cellSize: number;
}

function PoolRow({ label, current, max }: { label: string; current: number; max: number }) {
  return (
    <div className={styles.sidePanelPool}>
      <dt>{label}</dt>
      <dd>
        <meter min={0} max={max} value={current} aria-label={`${label} ${current} de ${max}`} />
        <span>
          {current}/{max}
        </span>
      </dd>
    </div>
  );
}

export function TokenSheet({ token, sceneHasTokens, number, cellSize }: TokenSheetProps) {
  if (!token) {
    return (
      <PaperCard label="Ficha do token">
        <p className={sheet.sheetMuted}>
          {sceneHasTokens
            ? "Selecione um token no mapa para ler a ficha dele aqui."
            : "Esta cena ainda não tem tokens."}
        </p>
      </PaperCard>
    );
  }

  const pools = POOLS.flatMap(({ key, label }) => {
    const pool = token[key];
    return pool ? [{ key, label, ...pool }] : [];
  });

  return (
    <PaperCard label="Ficha do token" title={token.name} meta={`Nº ${number}`}>
      <dl className={styles.sidePanelSheet}>
        {pools.map(({ key, label, current, max }) => (
          <PoolRow key={key} label={label} current={current} max={max} />
        ))}
        <div className={styles.sidePanelLine}>
          <dt>Tamanho</dt>
          <dd>{cells.format(token.size / cellSize)} quadros</dd>
        </div>
        <div className={styles.sidePanelLine}>
          <dt>Condições</dt>
          <dd>{token.conditions?.join(", ") ?? "nenhuma"}</dd>
        </div>
        <div className={styles.sidePanelLine}>
          <dt>Jogadores veem</dt>
          <dd>{token.visible ? (token.hpHiddenFromPlayers ? "sem os PV" : "sim") : "não"}</dd>
        </div>
      </dl>
    </PaperCard>
  );
}
