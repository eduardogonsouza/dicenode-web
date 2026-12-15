import type { UseQueryResult } from "@tanstack/react-query";
import { Navigate, useParams, useSearchParams } from "react-router";
import { describeError } from "@/api/describeError";
import { LoadingScreen } from "@/components/LoadingScreen";
import { Notice } from "@/components/Notice";
import { PageTabs } from "@/components/PageTabs";
import { useOwnProfile, useUserProfile } from "@/hooks/profile/queries";
import type { UserProfile } from "@/types/profile";
import { useSession } from "@/utils/session/store";
import styles from "@/styles/profile.module.scss";
import { AboutTab } from "./components/AboutTab";
import { AgentsTab } from "./components/AgentsTab";
import { CampaignsTab } from "./components/CampaignsTab";
import { ProfileHeader } from "./components/ProfileHeader";
import { RollsTab } from "./components/RollsTab";

function tabsOf({ campaigns, agents, stats }: UserProfile) {
  return [
    { key: "sobre", label: "Sobre" },
    ...(campaigns ? [{ key: "campanhas", label: "Campanhas", count: campaigns.length }] : []),
    ...(agents ? [{ key: "agentes", label: "Agentes", count: agents.length }] : []),
    ...(stats ? [{ key: "rolagens", label: "Rolagens" }] : []),
  ];
}

function TabBody({ tab, profile }: { tab: string; profile: UserProfile }) {
  switch (tab) {
    case "campanhas":
      return <CampaignsTab campaigns={profile.campaigns ?? []} />;
    case "agentes":
      return <AgentsTab profile={profile} />;
    case "rolagens":
      return <RollsTab profile={profile} />;
    default:
      return <AboutTab profile={profile} />;
  }
}

function ProfileView({ profile }: { profile: UserProfile }) {
  const [params] = useSearchParams();
  if (profile.relation === "stranger") {
    return (
      <article
        className={`${styles.profilePage} max-md:shadow-none max-md:[&>button[aria-haspopup]]:w-[calc(100%-32px)] max-md:[&>button[aria-haspopup]]:mx-4`}
      >
        <ProfileHeader profile={profile} />
        <p className={`${styles.profileStrangerNote} max-md:mx-4`}>
          Vocês não dividem nenhuma campanha.
        </p>
      </article>
    );
  }
  const tabs = tabsOf(profile);
  const current = tabs.find(({ key }) => key === params.get("aba"))?.key ?? "sobre";
  return (
    <article
      className={`${styles.profilePage} max-md:shadow-none max-md:[&>button[aria-haspopup]]:w-[calc(100%-32px)] max-md:[&>button[aria-haspopup]]:mx-4`}
    >
      <ProfileHeader profile={profile} />
      <PageTabs
        label="Seções do perfil"
        tabs={tabs.map((tab) => ({ ...tab, to: `?aba=${tab.key}`, current: tab.key === current }))}
      />
      <div className={`${styles.profileTabBody} max-md:mx-4`}>
        <TabBody tab={current} profile={profile} />
      </div>
    </article>
  );
}

function Loaded({ query }: { query: UseQueryResult<UserProfile> }) {
  if (query.data) return <ProfileView profile={query.data} />;
  if (query.isError) {
    return (
      <div className="max-md:m-4">
        <Notice tone="alert" onRetry={() => void query.refetch()}>
          {describeError(query.error)}
        </Notice>
      </div>
    );
  }
  return <LoadingScreen label="Abrindo o perfil…" contained />;
}

function OwnProfile() {
  return <Loaded query={useOwnProfile()} />;
}

function OtherProfile({ userId }: { userId: string }) {
  return <Loaded query={useUserProfile(userId)} />;
}

export function ProfilePage() {
  const { userId } = useParams();
  const myId = useSession()?.profile.id;
  if (!userId) return <OwnProfile />;
  if (userId === myId) return <Navigate to="/perfil" replace />;
  return <OtherProfile userId={userId} />;
}
