import type { ProfileRelation, ProfileVisibility, UserProfile } from "@/types/profile";
import { DAYS, TURNS } from "@/utils/profile/options";

const GATED_FIELDS: Record<Exclude<keyof ProfileVisibility, "showcase">, (keyof UserProfile)[]> = {
  about: ["bio", "likes"],
  play: ["experience", "experienceYears", "favoriteElement", "availability"],
  discord: ["discord"],
  campaigns: ["campaigns"],
  stats: ["stats"],
};

export function availabilityRows(slots: string[]) {
  return TURNS.map(({ value, label }) => ({
    turn: value,
    label,
    days: DAYS.map((day) => slots.includes(`${day.value}-${value}`)),
  })).filter((row) => row.days.includes(true));
}

function canSee(relation: ProfileRelation, visibility?: string) {
  switch (relation) {
    case "self":
      return true;
    case "master":
      return visibility === "masters" || visibility === "members";
    case "member":
      return visibility === "members";
    default:
      return false;
  }
}

export function visibleTo(profile: UserProfile, relation: ProfileRelation): UserProfile {
  if (relation === "self") {
    return { ...profile, relation };
  }
  const { userId, displayName, avatarUrl } = profile;
  if (relation === "stranger") {
    return { userId, displayName, relation, avatarUrl, coverUrl: null };
  }
  const visibility = profile.editable?.visibility;
  const hidden = new Set<string>(["editable"]);
  for (const [section, fields] of Object.entries(GATED_FIELDS)) {
    if (!canSee(relation, visibility?.[section as keyof ProfileVisibility])) {
      fields.forEach((field) => hidden.add(field));
    }
  }
  if (relation !== "master") {
    hidden.add("limits");
  }
  const visible = Object.fromEntries(Object.entries(profile).filter(([key]) => !hidden.has(key)));
  const showcaseVisible = canSee(relation, visibility?.showcase);
  const agents = profile.agents?.filter((agent) => showcaseVisible || !agent.showcased);
  return { ...(visible as UserProfile), relation, agents };
}
