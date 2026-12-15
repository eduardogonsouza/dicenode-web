import { Switch } from "@base-ui/react/switch";
import { useId, type ReactNode } from "react";
import { ArrangeSettings } from "@/components/ArrangeSettings";
import { Dialog } from "@/components/Dialog";
import {
  setAutoPanels,
  setFollowTurn,
  setManyPanels,
  setPlayerRollAlerts,
  useAutoPanels,
  useFollowTurn,
  useManyPanels,
  usePlayerRollAlerts,
} from "@/utils/tabletop/editor/preferences";
import type { DockPanelId } from "@/types/editor";
import type { LiveSettings } from "@/types/live";
import type { TableOptions } from "@/types/tabletop";
import styles from "@/styles/components.module.scss";

interface TableSettingsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  options: TableOptions;
  onOptions: (patch: Partial<TableOptions>) => void;
  live: LiveSettings;
  onLive: (patch: Partial<LiveSettings>) => void;
  remote: boolean;
  panels: readonly DockPanelId[];
}

interface ToggleOptionProps {
  name: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

interface SettingsGroupProps {
  title: string;
  note: string;
  children: ReactNode;
}

function ToggleOption({ name, hint, checked, onChange }: ToggleOptionProps) {
  const id = useId();
  return (
    <li className={styles.tableSettingsOption}>
      <span className={styles.tableSettingsText}>
        <label htmlFor={id} className={styles.tableSettingsName}>
          {name}
        </label>
        <span id={`${id}-hint`} className={styles.tableSettingsHint}>
          {hint}
        </span>
      </span>
      <Switch.Root
        id={id}
        aria-describedby={`${id}-hint`}
        className={`${styles.paperControlsSwitch} pointer-coarse:before:absolute pointer-coarse:before:inset-x-[-6px] pointer-coarse:before:inset-y-[-14px] pointer-coarse:before:content-['']`}
        checked={checked}
        onCheckedChange={onChange}
      >
        <Switch.Thumb className={styles.paperControlsSwitchThumb} />
      </Switch.Root>
    </li>
  );
}

function SettingsGroup({ title, note, children }: SettingsGroupProps) {
  return (
    <section className={styles.tableSettingsGroup} aria-label={title}>
      <header className={styles.tableSettingsHead}>
        <h3 className={styles.tableSettingsTitle}>{title}</h3>
        <p className={styles.tableSettingsNote}>{note}</p>
      </header>
      <ul className={styles.tableSettingsList}>{children}</ul>
    </section>
  );
}

export function TableSettings({
  open,
  onOpenChange,
  options,
  onOptions,
  live,
  onLive,
  remote,
  panels,
}: TableSettingsProps) {
  const followTurn = useFollowTurn();
  const autoPanels = useAutoPanels();
  const manyPanels = useManyPanels();
  const playerRollAlerts = usePlayerRollAlerts();
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Configurações da mesa" side>
      <div className={styles.tableSettingsBody}>
        <SettingsGroup title="Regras da mesa" note="Ficam salvas com esta mesa.">
          <ToggleOption
            name="Morrendo no PV 0"
            hint="Marca a condição sozinho quando o dano zera o PV."
            checked={options.autoDying}
            onChange={(autoDying) => onOptions({ autoDying })}
          />
          <ToggleOption
            name="Ícones de condição"
            hint="Mostra as condições em volta do token, aqui e na tela dos jogadores."
            checked={options.conditionIcons}
            onChange={(conditionIcons) => onOptions({ conditionIcons })}
          />
          <ToggleOption
            name="Auras"
            hint="Desenha o alcance da aura de cada token no mapa."
            checked={options.auras}
            onChange={(auras) => onOptions({ auras })}
          />
          <ToggleOption
            name="Avisos de gatilho"
            hint="Avisa e toca o som quando um token entra numa zona de gatilho."
            checked={options.triggerAlerts}
            onChange={(triggerAlerts) => onOptions({ triggerAlerts })}
          />
        </SettingsGroup>
        <SettingsGroup
          title="Transmissão"
          note={remote ? "Valem para quem está vendo a mesa." : "Mesas na nuvem têm mais opções."}
        >
          <ToggleOption
            name="Seguir minha vista"
            hint="A tela dos jogadores acompanha o que você está olhando."
            checked={live.followMaster}
            onChange={(followMaster) => onLive({ followMaster })}
          />
          {remote && (
            <>
              <ToggleOption
                name="Jogadores movem os próprios tokens"
                hint="Cada jogador arrasta o token ligado à sua ficha."
                checked={live.ownTokensMovable}
                onChange={(ownTokensMovable) => onLive({ ownTokensMovable })}
              />
              <ToggleOption
                name="Jogadores desenham"
                hint="Libera a caneta na tela de cada jogador."
                checked={live.playersDraw}
                onChange={(playersDraw) => onLive({ playersDraw })}
              />
              <ToggleOption
                name="Trilha para jogadores online"
                hint="A trilha da cena toca também no navegador de cada jogador."
                checked={live.playerSound}
                onChange={(playerSound) => onLive({ playerSound })}
              />
            </>
          )}
        </SettingsGroup>
        <SettingsGroup title="Só para mim" note="Valem neste navegador.">
          <ToggleOption
            name="Ir até o token da vez"
            hint="Leva sua vista ao token que está agindo no combate."
            checked={followTurn}
            onChange={setFollowTurn}
          />
          <ToggleOption
            name="Abrir painéis sozinho"
            hint="Abre Ordem de ação ao pôr alguém no combate, Dados ao rolar e Jogadores veem ao pôr no ar."
            checked={autoPanels}
            onChange={setAutoPanels}
          />
          <ToggleOption
            name="Vários painéis abertos"
            hint="Abrir um painel não fecha os outros. Desligado, fica um por vez e nenhum some da vista."
            checked={manyPanels}
            onChange={setManyPanels}
          />
          {remote && (
            <ToggleOption
              name="Avisar rolagens dos jogadores"
              hint="Mostra um aviso quando um jogador rola na ficha. A rolagem entra no painel Dados de qualquer jeito."
              checked={playerRollAlerts}
              onChange={setPlayerRollAlerts}
            />
          )}
        </SettingsGroup>
        <ArrangeSettings panels={panels} />
      </div>
    </Dialog>
  );
}
