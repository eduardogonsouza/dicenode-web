import { AboutMeCard, HowIPlayCard, LimitsCard } from "@/components/profile/AboutCards";
import type { UserProfile } from "@/types/profile";

export function AboutTab({ profile }: { profile: UserProfile }) {
  const own = profile.relation === "self";
  return (
    <>
      <AboutMeCard profile={profile} own={own} />
      <HowIPlayCard profile={profile} own={own} />
      <LimitsCard profile={profile} own={own} />
    </>
  );
}
