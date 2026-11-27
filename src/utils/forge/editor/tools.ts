import type { Ink, ToolId } from "@/types/forge";

export interface ToolDef {
  id: ToolId;
  label: string;
  key: string;
  hint: string;
}

export const TOOLS: readonly ToolDef[] = [
  {
    id: "select",
    label: "Selecionar",
    key: "V",
    hint: "Clique para escolher, arraste para mover, use as alças para girar e redimensionar. Clique duas vezes num texto para editar.",
  },
  {
    id: "hand",
    label: "Mão",
    key: "H",
    hint: "Arraste para mover a vista. Roda do mouse aproxima; Espaço também ativa a mão.",
  },
  {
    id: "crop",
    label: "Recortar",
    key: "C",
    hint: "Ajuste o retângulo e aperte Enter ou “Aplicar recorte”.",
  },
  {
    id: "brush",
    label: "Pincel",
    key: "B",
    hint: "Desenhe à mão livre. Cada traço vira uma camada.",
  },
  {
    id: "eraser",
    label: "Borracha",
    key: "E",
    hint: "Apaga os pixels de todas as camadas abaixo do traço. Desfaça com Ctrl Z.",
  },
  { id: "text", label: "Texto", key: "T", hint: "Clique no documento para criar um texto." },
  { id: "rect", label: "Retângulo", key: "R", hint: "Arraste para desenhar." },
  { id: "ellipse", label: "Elipse", key: "O", hint: "Arraste para desenhar." },
  { id: "line", label: "Linha", key: "L", hint: "Arraste para desenhar." },
  {
    id: "picker",
    label: "Conta-gotas",
    key: "I",
    hint: "Clique para pegar a cor do documento.",
  },
];

export function toolDef(id: ToolId): ToolDef {
  return TOOLS.find((tool) => tool.id === id) ?? (TOOLS[0] as ToolDef);
}

export const INK_DEFAULT: Readonly<Ink> = {
  color: "#2a2118",
  stroke: "#9b2a20",
  strokeWidth: 4,
  size: 8,
  opacity: 100,
  font: "Special Elite",
  fontSize: 40,
};
