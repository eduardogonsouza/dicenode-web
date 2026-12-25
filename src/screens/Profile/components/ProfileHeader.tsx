import { Avatar } from "@/components/Avatar";
import { CampaignArt } from "@/components/CampaignArt";
import type { UserProfile } from "@/types/profile";
import { rolesLine } from "@/utils/profile/display";
import { CoverEdit } from "./CoverEdit";
import { EditLink } from "./EditLink";

interface ProfileHeaderProps {
  profile: UserProfile;
  editing?: boolean;
}

export function ProfileHeader({ profile, editing = false }: ProfileHeaderProps) {
  const { relation, coverUrl, avatarUrl, pronouns, discord, campaigns } = profile;
  const name = profile.displayName ?? "Sem nome";
  const line = [rolesLine(campaigns ?? []), pronouns, discord].filter(Boolean).join(" · ");
  return (
    <header>
      <div className="relative h-[150px] md:h-[210px] overflow-hidden border border-line rounded-lg">
        <CampaignArt
          campaign={{ name: "", coverUrl: coverUrl ?? undefined }}
          className="size-full"
        />
        {relation === "self" && !editing && <CoverEdit profile={profile} />}
      </div>
      <div className="relative z-1 flex flex-wrap md:flex-nowrap items-end justify-between gap-3 md:gap-4.5 mt-[-42px] md:mt-[-46px] mx-1 md:mx-6 mb-6 md:mb-7">
        <Avatar name={name} url={avatarUrl} size="xl" />
        <div className="order-2 md:order-0 flex-[1_0_100%] md:flex-1 min-w-0">
          <h1 className="m-0 [font:700_var(--text-2xl)/1.15_var(--font-sans)] max-md:text-[length:var(--text-nav-title-sm)] tracking-[-0.01em] wrap-anywhere">
            {name}
          </h1>
          {line && (
            <p className="m-0 [font:400_var(--text-md)/1.45_var(--font-sans)] text-muted wrap-anywhere">
              {line}
            </p>
          )}
        </div>
        {relation === "self" && !editing && <EditLink section="identidade" />}
      </div>
    </header>
  );
}
