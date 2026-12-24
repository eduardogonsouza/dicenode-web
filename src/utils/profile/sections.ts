import type { ProfileVisibility, UserProfile } from "@/types/profile";

export interface SectionBodies {
  identity: {
    displayName: string;
    pronouns: string;
    discord: string;
    avatarAssetId: string | null;
    coverAssetId: string | null;
  };
  about: { bio: string; likes: string[] };
  play: {
    experience: string | null;
    experienceYears: number | null;
    favoriteElement: string | null;
    availability: string[];
  };
  limits: { lines: string[]; veils: string[] };
  showcase: { characterIds: string[] };
}

export type DraftSection = keyof SectionBodies;
export type VisibilityField = keyof ProfileVisibility;

export interface SectionProps<S extends DraftSection> {
  profile: UserProfile;
  value: SectionBodies[S];
  onChange: (value: SectionBodies[S]) => void;
  onSaved: () => void;
  onCancel: () => void;
}

export const EDIT_PARAM = "editar";
export const EDIT_KEYS = ["identidade", "sobre", "jogo", "limites", "vitrine"] as const;
export type EditKey = (typeof EDIT_KEYS)[number];

export function toEditKey(value: string | null): EditKey | null {
  return EDIT_KEYS.find((key) => key === value) ?? null;
}

const READERS: { [S in DraftSection]: (profile: UserProfile) => SectionBodies[S] } = {
  identity: ({ displayName, pronouns, discord, editable }) => ({
    displayName: displayName ?? "",
    pronouns: pronouns ?? "",
    discord: discord ?? "",
    avatarAssetId: editable?.avatarAssetId ?? null,
    coverAssetId: editable?.coverAssetId ?? null,
  }),
  about: ({ bio, likes }) => ({ bio: bio ?? "", likes: likes ?? [] }),
  play: (profile) => ({
    experience: profile.experience ?? null,
    experienceYears: profile.experienceYears ?? null,
    favoriteElement: profile.favoriteElement ?? null,
    availability: profile.availability ?? [],
  }),
  limits: ({ limits }) => ({ lines: limits?.lines ?? [], veils: limits?.veils ?? [] }),
  showcase: ({ editable }) => ({ characterIds: editable?.showcaseCharacterIds ?? [] }),
};

export function savedBody<S extends DraftSection>(section: S, profile: UserProfile) {
  return READERS[section](profile) as SectionBodies[S];
}

export function isChanged<S extends DraftSection>(
  section: S,
  profile: UserProfile,
  draft: SectionBodies[S],
) {
  return JSON.stringify(draft) !== JSON.stringify(savedBody(section, profile));
}
