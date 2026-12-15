import {
  IconHelp,
  IconLayoutSidebarRight,
  IconPhotoPlus,
  IconPointer,
  IconTypography,
} from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { keyLabel } from "@/utils/keys";
import styles from "@/styles/forgeEditor.module.scss";

interface ForgeGuideProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  panelsOpen: boolean;
  onSelectTool: () => void;
  onImportImage: () => void;
  onTextTool: () => void;
  onShowPanels: () => void;
}

interface GuideStep {
  title: string;
  text: string;
  action?: { label: string; icon: ReactNode; run: () => void };
}

const SHORTCUTS: readonly [string, string][] = [
  ["V / B / T", "Selecionar, pincel e texto"],
  ["Espaço + arrastar", "Mover a folha"],
  ["Ctrl+Z / Ctrl+Shift+Z", "Desfazer e refazer"],
  ["Ctrl+O / Ctrl+S", "Importar imagem e salvar"],
  ["Ctrl+0 / Tab", "Ajustar à tela e abrir/fechar painéis"],
  ["Del", "Remover a camada selecionada"],
];

export function ForgeGuide({
  open,
  onOpenChange,
  panelsOpen,
  onSelectTool,
  onImportImage,
  onTextTool,
  onShowPanels,
}: ForgeGuideProps) {
  const steps: GuideStep[] = [
    {
      title: "Mude texto e elementos",
      text: "Clique em qualquer peça do modelo para mover ou redimensionar. Dê duplo clique num texto para reescrever.",
      action: {
        label: "Usar Selecionar",
        icon: <IconPointer aria-hidden="true" />,
        run: onSelectTool,
      },
    },
    {
      title: "Adicione imagens e pistas",
      text: "Importe fotos, recortes ou selos do seu computador para criar novas camadas no documento.",
      action: {
        label: "Importar imagem",
        icon: <IconPhotoPlus aria-hidden="true" />,
        run: onImportImage,
      },
    },
    {
      title: "Escreva, desenhe e recorte",
      text: "Na barra da esquerda ficam texto, pincel, borracha, formas e recorte. A barra no alto ajusta cor e espessura da ferramenta ativa.",
      action: {
        label: "Escrever texto",
        icon: <IconTypography aria-hidden="true" />,
        run: onTextTool,
      },
    },
    {
      title: "Organize as camadas",
      text: "Nos painéis da direita você reordena camadas, ajusta opacidade e cores ou volta pelo histórico.",
      action: !panelsOpen
        ? {
            label: "Mostrar painéis",
            icon: <IconLayoutSidebarRight aria-hidden="true" />,
            run: onShowPanels,
          }
        : undefined,
    },
    {
      title: "Salve e compartilhe na Forja",
      text: "Salve o documento na campanha. Enquanto estiver privado, só você vê; ligue o compartilhamento quando quiser revelar aos jogadores.",
    },
  ];

  const run = (action: () => void) => {
    onOpenChange(false);
    action();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Como usar o editor">
      <ol className={styles.forgeGuideSteps}>
        {steps.map(({ title, text, action }) => (
          <li key={title} className={styles.forgeGuideStep}>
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
      <section
        className={`${styles.forgeGuideKeys} pointer-coarse:hidden`}
        aria-label="Atalhos do teclado"
      >
        <h3 className={styles.forgeGuideKeysTitle}>
          <IconHelp aria-hidden="true" />
          Atalhos rápidos
        </h3>
        <dl>
          {SHORTCUTS.map(([keys, meaning]) => (
            <div key={keys}>
              <dt>
                <kbd>{keyLabel(keys)}</kbd>
              </dt>
              <dd>{meaning}</dd>
            </div>
          ))}
        </dl>
      </section>
    </Dialog>
  );
}
