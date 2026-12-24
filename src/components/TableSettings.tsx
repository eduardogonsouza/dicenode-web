import { useId, type ReactNode } from "react";
import { ArrangeSettings } from "@/components/ArrangeSettings";
import { Dialog } from "@/components/Dialog";
import { PaperSwitch } from "@/components/PaperControls";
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
import type { TableOptions } from "@/types/tabletop";

const TABLE_SETTINGS_OPTION =
  "flex items-center justify-between gap-5 py-3 border-b border-line last:border-b-0";
const TABLE_SETTINGS_TEXT = "grid gap-0.5 min-w-0";
const TABLE_SETTINGS_NAME =
  "[font:600_var(--text-lg)/1.35_var(--font-sans)] text-text cursor-pointer";
const TABLE_SETTINGS_HINT =
  "[font:400_var(--text-md)/1.4_var(--font-sans)] text-muted max-w-[52ch]";
const TABLE_SETTINGS_BODY =
  "grid content-start gap-7 flex-1 min-h-0 overflow-y-auto overscroll-contain pt-[18px] px-[22px] pb-[calc(28px+env(safe-area-inset-bottom))] border-t-2 border-line-strong mt-4";

interface TableSettingsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  options: TableOptions;
  onOptions: (patch: Partial<TableOptions>) => void;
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
    <li className={TABLE_SETTINGS_OPTION}>
      <span className={TABLE_SETTINGS_TEXT}>
        <label htmlFor={id} className={TABLE_SETTINGS_NAME}>
          {name}
        </label>
        <span id={`${id}-hint`} className={TABLE_SETTINGS_HINT}>
          {hint}
        </span>
      </span>
      <PaperSwitch
        id={id}
        aria-describedby={`${id}-hint`}
        checked={checked}
        onCheckedChange={onChange}
      />
    </li>
  );
}

function SettingsGroup({ title, note, children }: SettingsGroupProps) {
  return (
    <section className="grid gap-1" aria-label={title}>
      <header className="grid gap-1 pb-2 border-b border-line-strong">
        <h3 className="m-0 [font:700_var(--text-xl)/1.25_var(--font-sans)] text-text">{title}</h3>
        <p className="m-0 [font:400_var(--text-md)/1.4_var(--font-sans)] text-muted">{note}</p>
      </header>
      <ul className="grid m-0 p-0 list-none">{children}</ul>
    </section>
  );
}

export function TableSettings({
  open,
  onOpenChange,
  options,
  onOptions,
  remote,
  panels,
}: TableSettingsProps) {
  const followTurn = useFollowTurn();
  const autoPanels = useAutoPanels();
  const manyPanels = useManyPanels();
  const playerRollAlerts = usePlayerRollAlerts();
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Configurações da mesa" side>
      <div className={TABLE_SETTINGS_BODY}>
        <SettingsGroup title="Regras da mesa" note="Ficam salvas com esta mesa.">
          <ToggleOption
            name="Marcar Morrendo quando o PV zerar"
            hint="Quando um dano zera o PV, o token ganha a condição Morrendo."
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
        <SettingsGroup title="Só para mim" note="Valem neste navegador.">
          <ToggleOption
            name="Ir até o token da vez"
            hint="O mapa se move até o token que está agindo no combate."
            checked={followTurn}
            onChange={setFollowTurn}
          />
          <ToggleOption
            name="Abrir painéis sozinho"
            hint="Abre o painel Ordem de ação quando alguém entra no combate, Dados quando há rolagem e Jogadores veem quando você põe uma cena no ar."
            checked={autoPanels}
            onChange={setAutoPanels}
          />
          <ToggleOption
            name="Vários painéis abertos"
            hint="Ligado, abrir um painel não fecha os outros; desligado, fica um de cada vez."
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
