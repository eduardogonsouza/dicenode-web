import { IconEraser, IconLoader2 } from "@tabler/icons-react";
import { LIVE_STATUS, PollControl } from "@/components/PollControl";
import { useState } from "react";
import { SwitchRow, inputClass } from "@/components/PaperControls";
import { ProfileLink } from "@/components/ProfileLink";
import type { TokenOwner } from "@/types/editor";
import type { LivePlayer, LivePoll, LiveSettings, LiveStatus } from "@/types/live";
import { TextButton } from "@/components/TextButton";

interface LiveConsoleProps {
  status: LiveStatus;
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

const PLAYERS = [
  "grid mt-1.5 mb-1 mx-0 p-0 list-none",
  "[&>li]:flex [&>li]:items-center [&>li]:justify-between [&>li]:gap-2 [&>li]:py-[3px] [&>li]:px-0",
  "[&>li]:[font:700_var(--text-sm)/1.4_var(--font-sans)] [&>li]:border-b [&>li]:border-line",
].join(" ");

const LOADING = [
  "inline-flex items-center gap-[5px] flex-none [font:500_var(--text-xs)/1.2_var(--font-sans)] text-muted whitespace-nowrap",
  "[&_svg]:size-3.5 [&_svg]:text-muted",
].join(" ");

const SPINNER = "animate-spin motion-reduce:animate-none in-data-reduce-motion:animate-none";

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
        <input
          className={inputClass}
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
  offline: "Sem internet. Agora só as janelas deste computador veem a mesa.",
  unauthorized: "Sua sessão expirou. Entre de novo para quem joga online voltar a ver a mesa.",
};

export function LiveConsole({
  status,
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
      <p className={LIVE_STATUS} role="status">
        {STATUS_TEXT[status]}
      </p>
      {players.length > 0 ? (
        <ul className={PLAYERS} aria-label="Jogadores conectados">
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
              {(player.pendingImages ?? 0) > 0 && (
                <span className={LOADING} role="status">
                  <IconLoader2 className={SPINNER} aria-hidden="true" />
                  <span>carregando imagens</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className={LIVE_STATUS}>Nenhum jogador conectado ainda.</p>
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
            label="Tocar a música da cena para os jogadores online"
            checked={settings.playerSound}
            onChange={(playerSound) => onSettings({ playerSound })}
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
