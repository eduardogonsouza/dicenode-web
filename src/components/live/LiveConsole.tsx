import { IconCopy, IconExternalLink } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { PaperCard } from "@/components/PaperCard";
import { SwitchRow } from "@/components/PaperControls";
import { ProfileLink } from "@/components/profile/ProfileLink";
import { plural } from "@/utils/format";
import type { TokenOwner } from "@/types/editor";
import type { LivePlayer, LiveSettings, LiveStatus } from "@/types/live";
import styles from "@/styles/live.module.scss";
import { TextButton } from "@/components/TextButton";

interface LiveConsoleProps {
  status: LiveStatus;
  players: LivePlayer[];
  settings: LiveSettings;
  playersPath: string;
  remote: boolean;
  owners?: TokenOwner[];
  onSettings: (patch: Partial<LiveSettings>) => void;
}

const STATUS_TEXT: Record<LiveStatus, string> = {
  local: "Só neste computador: abra a tela dos jogadores numa segunda janela.",
  connecting: "Conectando à transmissão…",
  online: "No ar pela internet e neste computador.",
  offline: "Sem conexão com o servidor. Este computador continua transmitindo.",
  unauthorized: "Sua sessão expirou. Entre de novo para transmitir pela internet.",
};

const COPY_LABELS = {
  idle: "Copiar link",
  copied: "Link copiado",
  failed: "Não deu para copiar",
} as const;

const COPY_FEEDBACK_MS = 2_500;

export function LiveConsole({
  status,
  players,
  settings,
  playersPath,
  remote,
  owners = [],
  onSettings,
}: LiveConsoleProps) {
  const [copy, setCopy] = useState<keyof typeof COPY_LABELS>("idle");
  const link = `${window.location.origin}${playersPath}`;

  useEffect(() => {
    if (copy === "idle") {
      return;
    }
    const timer = setTimeout(() => setCopy("idle"), COPY_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [copy]);

  const copyLink = () => {
    void navigator.clipboard
      .writeText(link)
      .then(() => setCopy("copied"))
      .catch(() => setCopy("failed"));
  };

  return (
    <PaperCard ruled label="Transmissão" meta={plural(players.length, "tela", "telas")}>
      <p className={styles.liveConsoleStatus} role="status">
        {STATUS_TEXT[status]}
      </p>
      {players.length > 0 ? (
        <ul className={styles.liveConsolePlayers} aria-label="Telas conectadas">
          {players.map((player) => (
            <li key={player.clientId}>
              {player.userId ? (
                <ProfileLink
                  userId={player.userId}
                  name={player.name}
                  avatarUrl={owners.find((owner) => owner.id === player.userId)?.avatarUrl}
                />
              ) : (
                player.name
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.liveConsoleStatus}>Nenhuma tela de jogador conectada.</p>
      )}
      <SwitchRow
        label="Seguir minha vista"
        checked={settings.followMaster}
        onChange={(followMaster) => onSettings({ followMaster })}
      />
      {remote && (
        <SwitchRow
          label="Jogadores controlam os próprios tokens"
          checked={settings.ownTokensMovable}
          onChange={(ownTokensMovable) => onSettings({ ownTokensMovable })}
        />
      )}
      <div className={styles.liveConsoleActions}>
        <TextButton onClick={() => window.open(playersPath, "dicenode-jogadores")}>
          <IconExternalLink aria-hidden="true" />
          Abrir tela dos jogadores
        </TextButton>
        {remote && (
          <TextButton onClick={copyLink} aria-live="polite">
            <IconCopy aria-hidden="true" />
            {COPY_LABELS[copy]}
          </TextButton>
        )}
      </div>
    </PaperCard>
  );
}
