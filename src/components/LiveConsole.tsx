import {
  IconEraser,
  IconLoader2,
  IconVolume,
  IconVolumeOff,
  type TablerIcon,
} from "@tabler/icons-react";
import { PollControl, LiveNote } from "@/components/PollControl";
import { useState } from "react";
import { SwitchRow, PaperInput } from "@/components/PaperControls";
import { ProfileLink } from "@/components/ProfileLink";
import type { TokenOwner } from "@/types/editor";
import type { LiveConnection, LivePlayer, LivePoll, LiveSettings, LiveStatus } from "@/types/live";
import type { SoundHealth } from "@/types/sound";
import { PanelError } from "@/components/PanelText";
import { RetryConnection } from "@/components/RetryConnection";
import { TextButton } from "@/components/TextButton";

interface LiveConsoleProps {
  connection: LiveConnection;
  onRetry: () => void;
  oversized: string | null;
  players: LivePlayer[];
  settings: LiveSettings;
  remote: boolean;
  owners?: TokenOwner[];
  onSettings: (patch: Partial<LiveSettings>) => void;
  pause: string | null;
  onPause: (pause: string | null) => void;
  poll: LivePoll | null;
  votes: ReadonlyMap<string, number>;
  onPoll: (poll: LivePoll | null) => void;
  onClearPlayerDrawings: () => void;
}

const DEFAULT_PAUSE = "Intervalo, voltamos em 10 minutos";

function PauseControl({ pause, onPause }: Pick<LiveConsoleProps, "pause" | "onPause">) {
  const [text, setText] = useState(pause ?? DEFAULT_PAUSE);
  const message = text.trim() || DEFAULT_PAUSE;
  return (
    <>
      <SwitchRow
        label="Pausar a tela dos jogadores"
        checked={pause !== null}
        onChange={(on) => onPause(on ? message : null)}
      />
      {pause !== null && (
        <PaperInput
          aria-label="Mensagem que aparece na pausa"
          maxLength={120}
          value={text}
          onChange={(event) => setText(event.currentTarget.value)}
          onBlur={() => onPause(message)}
        />
      )}
    </>
  );
}

const STATUS_TEXT: Record<LiveStatus, string> = {
  local:
    "Só funciona neste computador. Para mostrar numa TV, clique em Abrir a tela dos jogadores e arraste a janela para a TV.",
  connecting: "Conectando à internet…",
  online: "Quem joga online e as janelas abertas neste computador já veem a mesa.",
  offline: "Sem conexão. Agora só as janelas deste computador veem a mesa.",
  unauthorized: "Sua sessão expirou. Entre de novo para quem joga online voltar a ver a mesa.",
  denied: "Esta conta não é mais a mestre desta mesa, ou a mesa foi apagada.",
};

const HEALTH: Record<SoundHealth, { text: string; icon: TablerIcon }> = {
  ok: { text: "Ouvindo", icon: IconVolume },
  loading: { text: "Carregando o som", icon: IconVolume },
  muted: { text: "Som desligado", icon: IconVolumeOff },
  blocked: { text: "Falta tocar na tela", icon: IconVolumeOff },
  error: { text: "O som não abriu", icon: IconVolumeOff },
};

function SoundState({ health }: { health?: SoundHealth }) {
  if (!health) {
    return null;
  }
  const { text, icon: Icon } = HEALTH[health];
  return (
    <span
      className="inline-flex items-center gap-[5px] flex-none ml-auto [font:500_var(--text-xs)/1.2_var(--font-sans)] text-muted data-failing:text-text whitespace-nowrap [&_svg]:size-3.5"
      data-failing={["muted", "blocked", "error"].includes(health) || undefined}
    >
      <Icon aria-hidden="true" />
      {text}
    </span>
  );
}

export function LiveConsole({
  connection,
  onRetry,
  oversized,
  players,
  settings,
  remote,
  owners = [],
  onSettings,
  pause,
  onPause,
  poll,
  votes,
  onPoll,
  onClearPlayerDrawings,
}: LiveConsoleProps) {
  return (
    <>
      <LiveNote role="status">{STATUS_TEXT[connection.status]}</LiveNote>
      <RetryConnection connection={connection} onRetry={onRetry} />
      {oversized && (
        <PanelError role="alert">
          <span>
            A cena passou do limite de envio, e quem joga online parou de receber as mudanças. O que
            mais pesa: {oversized}. Apague uma parte ou divida em duas cenas.
          </span>
        </PanelError>
      )}
      {players.length > 0 ? (
        <ul
          className="grid mt-1.5 mb-1 mx-0 p-0 list-none [&>li]:flex [&>li]:items-center [&>li]:justify-between [&>li]:gap-2 [&>li]:py-[3px] [&>li]:px-0 [&>li]:[font:700_var(--text-sm)/1.4_var(--font-sans)] [&>li]:border-b [&>li]:border-line"
          aria-label="Jogadores conectados"
        >
          {players.map((player) => (
            <li key={player.clientId}>
              <span>
                {player.userId ? (
                  <ProfileLink
                    userId={player.userId}
                    name={player.name}
                    avatarUrl={owners.find((owner) => owner.id === player.userId)?.avatarUrl}
                  />
                ) : (
                  player.name
                )}
              </span>
              <SoundState health={player.sound} />
              {(player.pendingImages ?? 0) > 0 && (
                <span
                  className="inline-flex items-center gap-[5px] flex-none [font:500_var(--text-xs)/1.2_var(--font-sans)] text-muted whitespace-nowrap [&_svg]:size-3.5 [&_svg]:text-muted"
                  role="status"
                >
                  <IconLoader2
                    className="animate-spin motion-reduce:animate-none in-data-reduce-motion:animate-none"
                    aria-hidden="true"
                  />
                  <span>carregando imagens</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <LiveNote>Nenhum jogador conectado ainda.</LiveNote>
      )}
      <SwitchRow
        label="Mostrar só a parte do mapa que estou vendo"
        checked={settings.followMaster}
        onChange={(followMaster) => onSettings({ followMaster })}
      />
      {remote && (
        <>
          <SwitchRow
            label="Jogadores movem os próprios tokens"
            checked={settings.ownTokensMovable}
            onChange={(ownTokensMovable) => onSettings({ ownTokensMovable })}
          />
          <SwitchRow
            label="Jogadores desenham no mapa"
            checked={settings.playersDraw}
            onChange={(playersDraw) => onSettings({ playersDraw })}
          />
          <TextButton onClick={onClearPlayerDrawings}>
            <IconEraser aria-hidden="true" />
            Apagar os desenhos dos jogadores
          </TextButton>
        </>
      )}
      <PauseControl pause={pause} onPause={onPause} />
      <PollControl poll={poll} votes={votes} onPoll={onPoll} />
    </>
  );
}
