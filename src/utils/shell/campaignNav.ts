import {
  IconBooks,
  IconFlask,
  IconHammer,
  IconIdBadge2,
  IconLayoutDashboard,
  IconMap2,
  IconSkull,
  IconTrash,
  IconUsers,
  type Icon,
} from "@tabler/icons-react";
import { withCampaign } from "@/utils/campaigns/scope";
import { HOMEBREW_ROOT } from "@/utils/catalog/source";
import { isOrdem, systemOf } from "@/utils/systems/systems";
import type { Campaign } from "@/types/campaigns";
import type { Audience } from "./playStyle";

export interface NavNote {
  key: string;
  to: string;
  label: string;
  icon: Icon;
  audience?: Audience;
  hint?: string;
}

export const OVERVIEW_KEY = "visao-geral";

const TRASH: NavNote = {
  key: "lixeira",
  to: "/lixeira",
  label: "Lixeira",
  icon: IconTrash,
};

const CAMPAIGNS: NavNote = {
  key: "campanhas",
  to: "/campanhas",
  label: "Campanhas",
  icon: IconMap2,
};

const BASE_NOTES: NavNote[] = [
  CAMPAIGNS,
  {
    key: "agentes",
    to: "/fichas",
    label: "Agentes",
    icon: IconIdBadge2,
    audience: "play",
  },
  {
    key: "bestiario",
    to: "/arquivo",
    label: "Bestiário",
    icon: IconSkull,
    audience: "master",
  },
  { key: "catalogo", to: "/catalogo", label: "Catálogo", icon: IconBooks },
  TRASH,
];

export function campaignNotes(campaign: Campaign): NavNote[] {
  const scoped = (path: string) => withCampaign(path, campaign.id);
  const notes: NavNote[] = [
    {
      key: OVERVIEW_KEY,
      to: `/campanhas/${campaign.id}`,
      label: "Visão geral",
      icon: IconLayoutDashboard,
    },
    { key: "agentes", to: scoped("/fichas"), label: "Agentes", icon: IconIdBadge2 },
    {
      key: "bestiario",
      to: scoped("/arquivo"),
      label: "Bestiário",
      icon: IconSkull,
      hint: "As criaturas e objetos desta campanha, criados aqui ou trazidos do seu bestiário.",
    },
    {
      key: "homebrew",
      to: scoped(HOMEBREW_ROOT),
      label: "Homebrew",
      icon: IconFlask,
      hint: "Regras da casa: armas, itens, poderes e rituais que valem só nesta campanha.",
    },
    {
      key: "forja",
      to: `/campanhas/${campaign.id}/forja`,
      label: "Forja",
      icon: IconHammer,
      hint: "Documentos e pistas para mostrar aos jogadores.",
    },
    {
      key: "membros",
      to: `/campanhas/${campaign.id}/membros`,
      label: "Membros",
      icon: IconUsers,
    },
  ];
  const hidden = new Set([
    ...(campaign.role === "master" ? [] : ["bestiario", "forja"]),
    ...(systemOf(campaign.system)?.homebrew ? [] : ["homebrew"]),
  ]);
  return notes.filter(({ key }) => !hidden.has(key));
}

export function generalNotes(campaign: Campaign | null): NavNote[] {
  if (!campaign) return BASE_NOTES;
  if (!systemOf(campaign.system)?.catalog) return [CAMPAIGNS, TRASH];
  return [
    CAMPAIGNS,
    {
      key: "catalogo",
      to: withCampaign("/catalogo", campaign.id),
      label: "Catálogo",
      icon: IconBooks,
      hint: isOrdem(campaign.system)
        ? "As regras do livro e o homebrew desta campanha."
        : "Classes, espécies e outras regras abertas para consultar.",
    },
    TRASH,
  ];
}

const pathOf = (to: string) => to.split("?")[0] ?? to;

export function currentNote(notes: readonly NavNote[], pathname: string) {
  const matches = (note: NavNote) => {
    const base = pathOf(note.to);
    if (note.key === OVERVIEW_KEY) return pathname === base;
    return pathname === base || pathname.startsWith(`${base}/`);
  };
  return notes.find(matches)?.key ?? null;
}
