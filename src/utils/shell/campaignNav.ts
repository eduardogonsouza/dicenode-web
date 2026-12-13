import {
  IconArchive,
  IconBooks,
  IconFlask,
  IconId,
  IconMap,
  IconTrash,
  IconUsers,
  type Icon,
} from "@tabler/icons-react";
import { IconForge } from "@/screens/Players/components/IconForge";
import { withCampaign } from "@/utils/campaigns/scope";
import { HOMEBREW_ROOT } from "@/utils/catalog/source";
import type { Campaign } from "@/types/campaigns";
import type { Audience } from "./playStyle";

export interface NavNote {
  key: string;
  to: string;
  label: string;
  icon: Icon;
  audience?: Audience;
}

const TRASH: NavNote = {
  key: "lixeira",
  to: "/lixeira",
  label: "Lixeira",
  icon: IconTrash,
};

const BASE_NOTES: NavNote[] = [
  { key: "campanhas", to: "/campanhas", label: "Campanhas", icon: IconMap },
  {
    key: "agentes",
    to: "/fichas",
    label: "Agentes",
    icon: IconId,
    audience: "play",
  },
  {
    key: "bestiario",
    to: "/arquivo",
    label: "Bestiário",
    icon: IconArchive,
    audience: "master",
  },
  { key: "catalogo", to: "/catalogo", label: "Catálogo", icon: IconBooks },
  TRASH,
];

export function campaignNotes(campaign: Campaign): NavNote[] {
  const scoped = (path: string) => withCampaign(path, campaign.id);
  const notes: NavNote[] = [
    { key: "mesa", to: `/campanhas/${campaign.id}`, label: "Mesa", icon: IconMap },
    { key: "agentes", to: scoped("/fichas"), label: "Agentes", icon: IconId },
    {
      key: "bestiario",
      to: scoped("/arquivo"),
      label: "Bestiário",
      icon: IconArchive,
    },
    {
      key: "homebrew",
      to: scoped(HOMEBREW_ROOT),
      label: "Homebrew",
      icon: IconFlask,
    },
    {
      key: "forja",
      to: `/campanhas/${campaign.id}/forja`,
      label: "Forja",
      icon: IconForge,
    },
    {
      key: "membros",
      to: `/campanhas/${campaign.id}/membros`,
      label: "Membros",
      icon: IconUsers,
    },
  ];
  const masterOnly = new Set(["bestiario", "forja"]);
  return campaign.role === "master" ? notes : notes.filter(({ key }) => !masterOnly.has(key));
}

export function generalNotes(campaign: Campaign | null): NavNote[] {
  if (!campaign) return BASE_NOTES;
  return [
    {
      key: "catalogo",
      to: withCampaign("/catalogo", campaign.id),
      label: "Catálogo",
      icon: IconBooks,
    },
    TRASH,
  ];
}

const pathOf = (to: string) => to.split("?")[0] ?? to;

export function currentNote(notes: readonly NavNote[], pathname: string) {
  const matches = (note: NavNote) => {
    const base = pathOf(note.to);
    if (note.key === "mesa") return pathname === base;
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
