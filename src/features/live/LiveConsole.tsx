import { useState } from "react";
import { PaperCard } from "@/components/PaperCard";
import { ActionLink, SwitchRow } from "@/components/PaperControls";
import type { LivePlayer, LiveSettings, LiveStatus } from "@/types/live";
import styles from "./LiveConsole.module.css";

interface LiveConsoleProps {
  status: LiveStatus;
  players: LivePlayer[];
  settings: LiveSettings;
  playersPath: string;
  remote: boolean;
  onSettings: (patch: Partial<LiveSettings>) => void;
}

const STATUS_TEXT: Record<LiveStatus, string> = {
  local: "Só neste computador: abra a tela dos jogadores numa segunda janela.",
  connecting: "Conectando à transmissão…",
  online: "No ar pela internet e neste computador.",
  offline: "Sem conexão com o servidor. Este computador continua transmitindo.",
};

export function LiveConsole({
  status,
  players,
  settings,
  playersPath,
  remote,
  onSettings,
}: LiveConsoleProps) {
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}${playersPath}`;

  const copy = () => {
    void navigator.clipboard
      .writeText(link)
      .then(() => setCopied(true))
      .catch(() => setCopied(false));
  };

  return (
    <PaperCard
      label="Transmissão"
      meta={players.length === 1 ? "1 tela" : `${players.length} telas`}
    >
      <p className={styles.status}>{STATUS_TEXT[status]}</p>
      {players.length > 0 ? (
        <ul className={styles.players} aria-label="Telas conectadas">
          {players.map((player) => (
            <li key={player.clientId}>{player.name}</li>
          ))}
        </ul>
      ) : (
        <p className={styles.status}>Nenhuma tela de jogador conectada.</p>
      )}
      <SwitchRow
        label="Seguir minha vista"
        checked={settings.followMaster}
        onChange={(followMaster) => onSettings({ followMaster })}
      />
      {remote && (
        <SwitchRow
          label="Jogadores movem os próprios tokens"
          checked={settings.ownTokensMovable}
          onChange={(ownTokensMovable) => onSettings({ ownTokensMovable })}
        />
      )}
      <div className={styles.actions}>
        <ActionLink onClick={() => window.open(playersPath, "dicenode-jogadores")}>
          Abrir tela dos jogadores
        </ActionLink>
        {remote && (
          <ActionLink onClick={copy}>{copied ? "Link copiado" : "Copiar link"}</ActionLink>
        )}
      </div>
    </PaperCard>
  );
}
