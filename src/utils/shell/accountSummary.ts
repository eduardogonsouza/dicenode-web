import type { UserProfile } from "@/types/profile";

type Role = "master" | "player";

export function accountSummary(
  campaigns: UserProfile["campaigns"],
  naturalTwenties: number | undefined,
) {
  const count = (role: Role) => campaigns?.filter((campaign) => campaign.role === role).length ?? 0;
  const mastered = count("master");
  const played = count("player");
  const roles: Role[] = [
    ...(mastered ? ["master" as const] : []),
    ...(played ? ["player" as const] : []),
  ];
  return { mastered, played, naturalTwenties: naturalTwenties ?? 0, roles };
}
