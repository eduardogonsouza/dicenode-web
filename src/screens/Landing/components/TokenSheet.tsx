import { Card } from "@/components/Card";
import type { ResourcePool } from "@/types/editor";
import type { TokenEntity } from "@/types/tabletop";
import { PANEL_MUTED } from "@/components/panelClasses";

const SIDE_PANEL_POOL = [
  "grid [grid-template-columns:38px_1fr] items-center font-bold [&_dd]:grid [&_dd]:[grid-template-columns:1fr_auto]",
  "[&_dd]:items-center [&_dd]:gap-2.5 [&_dd]:tabular-nums",
].join(" ");

const POOL_METER = [
  "w-full h-[7px] appearance-none bg-raised border-0 rounded-[var(--radius-pill)]",
  "[&::-webkit-meter-bar]:h-[7px] [&::-webkit-meter-bar]:[background:var(--raised)]",
  "[&::-webkit-meter-bar]:border-0 [&::-webkit-meter-bar]:rounded-[var(--radius-pill)]",
  "[&::-webkit-meter-optimum-value]:[background:var(--text)]",
  "[&::-webkit-meter-suboptimum-value]:[background:var(--text)]",
  "[&::-webkit-meter-even-less-good-value]:[background:var(--text)]",
  "[&::-moz-meter-bar]:[background:var(--text)]",
].join(" ");

const SIDE_PANEL_SHEET =
  "m-[4px_0_0] [font:400_var(--text-sm)/26px_var(--font-sans)] [&_dt]:m-0 [&_dd]:m-0";

const SIDE_PANEL_LINE = "flex justify-between gap-3 [&_dd]:font-bold [&_dd]:text-right";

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
    <div className={SIDE_PANEL_POOL}>
      <dt>{label}</dt>
      <dd>
        <meter
          className={POOL_METER}
          min={0}
          max={max}
          value={current}
          aria-label={`${label} ${current} de ${max}`}
        />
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
      <Card label="Ficha do token">
        <p className={PANEL_MUTED}>
          {sceneHasTokens
            ? "Selecione um token no mapa para ler a ficha dele aqui."
            : "Esta cena ainda não tem tokens."}
        </p>
      </Card>
    );
  }

  const pools = POOLS.flatMap(({ key, label }) => {
    const pool = token[key];
    return pool ? [{ key, label, ...pool }] : [];
  });

  return (
    <Card label="Ficha do token" title={token.name} meta={`Nº ${number}`}>
      <dl className={SIDE_PANEL_SHEET}>
        {pools.map(({ key, label, current, max }) => (
          <PoolRow key={key} label={label} current={current} max={max} />
        ))}
        <div className={SIDE_PANEL_LINE}>
          <dt>Tamanho</dt>
          <dd>{cells.format(token.size / cellSize)} quadros</dd>
        </div>
        <div className={SIDE_PANEL_LINE}>
          <dt>Condições</dt>
          <dd>{token.conditions?.join(", ") ?? "nenhuma"}</dd>
        </div>
        <div className={SIDE_PANEL_LINE}>
          <dt>Jogadores veem</dt>
          <dd>{token.visible ? (token.hpHiddenFromPlayers ? "sem os PV" : "sim") : "não"}</dd>
        </div>
      </dl>
    </Card>
  );
}
