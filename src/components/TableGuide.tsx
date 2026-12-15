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
import styles from "@/styles/tabletop.module.scss";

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
      text: "Numa TV ou segunda janela deste computador. Na mesa de uma campanha, também dá para mandar o link para quem joga online.",
      action: {
        label: "Abrir a tela dos jogadores",
        icon: <IconDeviceTv aria-hidden="true" />,
        run: onOpenPlayers,
      },
    },
    {
      title: "Mostre a cena",
      text: waiting
        ? "Até você liberar, a tela dos jogadores mostra que a mesa está sendo preparada."
        : "A cena marcada no ar é a que os jogadores veem. Para trocar, abra outra cena e use Pôr esta cena no ar.",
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
      <ol className={styles.guideSteps}>
        {steps.map(({ title, text, action }) => (
          <li key={title} className={styles.guideStep}>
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
