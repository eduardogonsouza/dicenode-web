import {
  IconBroadcast,
  IconCloudFog,
  IconDeviceTv,
  IconPhoto,
  IconUser,
} from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { TextButton } from "@/components/TextButton";

const GUIDE_STEPS = "grid gap-(--space-5) m-0 mb-(--space-5) p-0 list-none [counter-reset:guide]";
const GUIDE_STEP =
  "grid grid-cols-[32px_minmax(0,1fr)] gap-y-(--space-1) gap-x-(--space-3) [counter-increment:guide] before:content-[counter(guide)] before:grid before:row-[1/span_3] before:place-items-center before:size-8 before:[font:400_var(--text-md)/1_var(--font-stencil)] before:text-text before:bg-raised before:border before:border-line-strong before:rounded-full [&_h3]:col-start-2 [&_h3]:m-0 [&_h3]:[font:700_var(--text-lg)/1.3_var(--font-sans)] [&_h3]:text-text [&_p]:col-start-2 [&_p]:m-0 [&_p]:[font:400_var(--text-md)/1.45_var(--font-sans)] [&_p]:text-muted [&_[data-text-button]]:col-start-2 [&_[data-text-button]]:justify-self-start [&_[data-text-button]]:mt-(--space-2)";

interface TableGuideProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  waiting: boolean;
  onChooseMap: () => void;
  onPlaceToken: () => void;
  onFog: () => void;
  onOpenPlayers: () => void;
  onGoLive: () => void;
  onShortcuts: () => void;
}

interface GuideStep {
  title: string;
  text: string;
  action?: { label: string; icon: ReactNode; run: () => void };
}

export function TableGuide({
  open,
  onOpenChange,
  waiting,
  onChooseMap,
  onPlaceToken,
  onFog,
  onOpenPlayers,
  onGoLive,
  onShortcuts,
}: TableGuideProps) {
  const steps: GuideStep[] = [
    {
      title: "Ponha o mapa",
      text: "Arraste uma imagem para a mesa ou escolha um arquivo. Cada cena tem o seu mapa.",
      action: {
        label: "Escolher imagem do mapa",
        icon: <IconPhoto aria-hidden="true" />,
        run: onChooseMap,
      },
    },
    {
      title: "Ponha os tokens",
      text: "Com Pôr token, na barra da esquerda, escolha quem entra e clique no mapa.",
      action: { label: "Pôr um token", icon: <IconUser aria-hidden="true" />, run: onPlaceToken },
    },
    {
      title: "Cubra o que é segredo",
      text: "Com Névoa, pinte o que os jogadores ainda não podem ver. Tokens escondidos também não aparecem para eles.",
      action: { label: "Usar a névoa", icon: <IconCloudFog aria-hidden="true" />, run: onFog },
    },
    {
      title: "Abra a tela dos jogadores",
      text: "Abre outra janela para pôr numa TV ou segunda tela; na mesa de uma campanha, também dá para mandar o link a quem joga online.",
      action: {
        label: "Abrir a tela dos jogadores",
        icon: <IconDeviceTv aria-hidden="true" />,
        run: onOpenPlayers,
      },
    },
    {
      title: "Mostre a cena",
      text: waiting
        ? "Os jogadores veem só um aviso de espera até você apertar Mostrar aos jogadores."
        : "Os jogadores veem a cena que está no ar; para trocar, abra outra cena e use Pôr esta cena no ar.",
      action: waiting
        ? {
            label: "Mostrar aos jogadores",
            icon: <IconBroadcast aria-hidden="true" />,
            run: onGoLive,
          }
        : undefined,
    },
  ];
  const run = (action: () => void) => {
    onOpenChange(false);
    action();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Como usar a mesa">
      <ol className={GUIDE_STEPS}>
        {steps.map(({ title, text, action }) => (
          <li key={title} className={GUIDE_STEP}>
            <h3>{title}</h3>
            <p>{text}</p>
            {action && (
              <Button onClick={() => run(action.run)}>
                {action.icon}
                {action.label}
              </Button>
            )}
          </li>
        ))}
      </ol>
      <TextButton className="pointer-coarse:hidden" onClick={() => run(onShortcuts)}>
        Ver os atalhos do teclado
      </TextButton>
    </Dialog>
  );
}
