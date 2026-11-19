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
export type Drafts = { [S in DraftSection]?: SectionBodies[S] };
export type VisibilityField = keyof Pick<ProfileVisibility, "about" | "play" | "showcase">;

export interface SectionProps<S extends DraftSection> {
  profile: UserProfile;
  value: SectionBodies[S];
  onChange: (value: SectionBodies[S]) => void;
  onSaved: () => void;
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

export function hasUnsavedDraft(profile: UserProfile, drafts: Drafts) {
  return (Object.keys(drafts) as DraftSection[]).some(
    (section) =>
      drafts[section] !== undefined &&
      JSON.stringify(drafts[section]) !== JSON.stringify(savedBody(section, profile)),
  );
}

export function previewProfile(profile: UserProfile, drafts: Drafts): UserProfile {
  const { displayName, pronouns, discord } = drafts.identity ?? profile;
  return { ...profile, displayName, pronouns, discord, limits: drafts.limits ?? profile.limits };
}
