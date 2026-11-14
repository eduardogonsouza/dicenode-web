import {
  IconArchive,
  IconBooks,
  IconFlask,
  IconId,
  IconMap,
  IconSettings,
  IconTrash,
  IconUsers,
  type Icon,
} from "@tabler/icons-react";
import { withCampaign } from "@/features/campaigns/scope";
import { SOURCE_PARAM } from "@/features/catalog/source";
import type { Campaign } from "@/types/campaigns";
import type { Audience } from "./playStyle";

export interface NavNote {
  key: string;
  to: string;
  label: string;
  icon: Icon;
  color: string;
  audience?: Audience;
}

const TRASH: NavNote = {
  key: "lixeira",
  to: "/lixeira",
  label: "Lixeira",
  icon: IconTrash,
  color: "lilac",
};
const SETTINGS: NavNote = {
  key: "configuracoes",
  to: "/configuracoes",
  label: "Configurações",
  icon: IconSettings,
  color: "sand",
};

const BASE_NOTES: NavNote[] = [
  { key: "campanhas", to: "/campanhas", label: "Campanhas", icon: IconMap, color: "yellow" },
  {
    key: "agentes",
    to: "/fichas",
    label: "Agentes",
    icon: IconId,
    color: "green",
    audience: "play",
  },
  {
    key: "bestiario",
    to: "/arquivo",
    label: "Bestiário",
    icon: IconArchive,
    color: "rose",
    audience: "master",
  },
  { key: "catalogo", to: "/catalogo", label: "Catálogo", icon: IconBooks, color: "blue" },
  TRASH,
  SETTINGS,
];

export function campaignNotes(campaign: Campaign): NavNote[] {
  const scoped = (path: string) => withCampaign(path, campaign.id);
  const notes: NavNote[] = [
    { key: "mesa", to: `/campanhas/${campaign.id}`, label: "Mesa", icon: IconMap, color: "yellow" },
    { key: "agentes", to: scoped("/fichas"), label: "Agentes", icon: IconId, color: "green" },
    {
      key: "bestiario",
      to: scoped("/arquivo"),
      label: "Bestiário",
      icon: IconArchive,
      color: "rose",
    },
    {
      key: "homebrew",
      to: `${scoped("/catalogo")}&${SOURCE_PARAM}=homebrew`,
      label: "Homebrew",
      icon: IconFlask,
      color: "lilac",
    },
    {
      key: "membros",
      to: `/campanhas/${campaign.id}/membros`,
      label: "Membros",
      icon: IconUsers,
      color: "sand",
    },
  ];
  return campaign.role === "master" ? notes : notes.filter(({ key }) => key !== "bestiario");
}

export function generalNotes(campaign: Campaign | null): NavNote[] {
  if (!campaign) return BASE_NOTES;
  return [
    {
      key: "catalogo",
      to: withCampaign("/catalogo", campaign.id),
      label: "Catálogo",
      icon: IconBooks,
      color: "blue",
    },
    TRASH,
    SETTINGS,
  ];
}

const pathOf = (to: string) => to.split("?")[0] ?? to;

export function currentNote(notes: readonly NavNote[], pathname: string, search: string) {
  const homebrew = new URLSearchParams(search).get(SOURCE_PARAM) === "homebrew";
  const onCatalog = pathname.startsWith("/catalogo");
  const matches = (note: NavNote) => {
    const base = pathOf(note.to);
    if (note.key === "mesa") return pathname === base;
    if (note.key === "homebrew") return onCatalog && homebrew;
    if (note.key === "catalogo") return onCatalog && !homebrew;
    return pathname === base || pathname.startsWith(`${base}/`);
  };
  return notes.find(matches)?.key ?? null;
}

export function initialsOf(name: string) {
  const words = name.split(/\s+/).filter((word) => word.length > 2);
  const letters =
    words.length >= 2
      ? words.slice(0, 2).map((word) => word[0])
      : [...(words[0] ?? name.trim())].slice(0, 2);
  return letters.join("").toUpperCase();
}
