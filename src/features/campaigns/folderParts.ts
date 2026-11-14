export type FolderPart =
  "meu-agente" | "mesa" | "grupo" | "agentes" | "bestiario" | "homebrew" | "membros";

interface PartTab {
  part: FolderPart;
  label: string;
}

const PLAYER_PARTS: PartTab[] = [
  { part: "meu-agente", label: "Meu agente" },
  { part: "mesa", label: "Mesa" },
  { part: "grupo", label: "Grupo" },
  { part: "homebrew", label: "Homebrew" },
];

const MASTER_PARTS: PartTab[] = [
  { part: "mesa", label: "Mesa" },
  { part: "agentes", label: "Agentes do grupo" },
  { part: "bestiario", label: "Bestiário" },
  { part: "homebrew", label: "Homebrew" },
  { part: "membros", label: "Membros e convites" },
];

export function partsFor(isMaster: boolean) {
  return isMaster ? MASTER_PARTS : PLAYER_PARTS;
}

export function resolvePart(isMaster: boolean, requested: string | undefined): FolderPart {
  const fallback: FolderPart = isMaster ? "mesa" : "meu-agente";
  return partsFor(isMaster).find(({ part }) => part === requested)?.part ?? fallback;
}

export function partPath(campaignId: string, part: FolderPart) {
  return `/campanhas/${campaignId}/${part}`;
}
