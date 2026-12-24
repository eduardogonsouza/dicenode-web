import type { UserProfile } from "@/types/profile";
import type { EditKey } from "@/utils/profile/sections";
import { AboutMeCard, HowIPlayCard, LimitsCard } from "./AboutCards";
import { SectionEditor } from "./SectionEditor";

const CARDS = [
  { key: "sobre", View: AboutMeCard },
  { key: "jogo", View: HowIPlayCard },
  { key: "limites", View: LimitsCard },
] as const;

export function AboutTab({ profile, editing }: { profile: UserProfile; editing: EditKey | null }) {
  return CARDS.map(({ key, View }) =>
    key === editing ? (
      <SectionEditor key={key} section={key} profile={profile} />
    ) : (
      <View key={key} profile={profile} own={profile.relation === "self"} />
    ),
  );
}
