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

const FORGE_GUIDE_STEPS =
  "grid gap-[var(--space-5)] m-[0_0_var(--space-5)] p-0 list-none [counter-reset:forge-guide]";

const FORGE_GUIDE_STEP = [
  "grid [grid-template-columns:32px_minmax(0,1fr)] gap-[var(--space-1)_var(--space-3)] [counter-increment:forge-guide]",
  "before:[content:counter(forge-guide)] before:grid before:[grid-row:1/span_3] before:place-items-center before:w-8 before:h-8",
  "before:[font:400_var(--text-md)/1_var(--font-stencil)] before:text-text before:bg-raised before:border before:border-solid",
  "before:border-line-strong before:rounded-full [&_h3]:[grid-column:2] [&_h3]:m-0",
  "[&_h3]:[font:700_var(--text-lg)/1.3_var(--font-sans)] [&_h3]:text-text [&_p]:[grid-column:2] [&_p]:m-0",
  "[&_p]:[font:400_var(--text-md)/1.45_var(--font-sans)] [&_p]:text-muted [&_[data-text-button]]:[grid-column:2]",
  "[&_[data-text-button]]:justify-self-start [&_[data-text-button]]:mt-[var(--space-2)]",
].join(" ");

const FORGE_GUIDE_KEYS = [
  "pt-[var(--space-4)] [border-top:1px_solid_var(--line)] [&_dl]:grid [&_dl]:gap-[var(--space-2)] [&_dl]:m-0 [&_dl>div]:flex",
  "[&_dl>div]:flex-wrap [&_dl>div]:items-baseline [&_dl>div]:justify-between [&_dl>div]:gap-[var(--space-2)]",
  "[&_dl>div]:[font:400_var(--text-sm)/1.4_var(--font-sans)] [&_dl>div]:text-muted [&_dt]:m-0 [&_dd]:m-0 [&_kbd]:py-0.5",
  "[&_kbd]:px-1.5 [&_kbd]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_kbd]:text-text [&_kbd]:bg-raised [&_kbd]:border",
  "[&_kbd]:border-solid [&_kbd]:border-line-strong [&_kbd]:[border-radius:var(--radius-xs)] pointer-coarse:hidden",
].join(" ");

const FORGE_GUIDE_KEYS_TITLE =
  "flex items-center gap-[var(--space-2)] m-[0_0_var(--space-3)] [font:700_var(--text-md)/1.3_var(--font-sans)] text-text [&_svg]:w-4 [&_svg]:h-4 [&_svg]:text-muted";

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
      <ol className={FORGE_GUIDE_STEPS}>
        {steps.map(({ title, text, action }) => (
          <li key={title} className={FORGE_GUIDE_STEP}>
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
      <section className={FORGE_GUIDE_KEYS} aria-label="Atalhos do teclado">
        <h3 className={FORGE_GUIDE_KEYS_TITLE}>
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
