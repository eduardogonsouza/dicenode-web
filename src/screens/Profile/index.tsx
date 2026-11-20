import type { UseQueryResult } from "@tanstack/react-query";
import { Navigate, useParams, useSearchParams } from "react-router";
import { describeError } from "@/api/describeError";
import { Notice } from "@/components/Notice";
import { PageTabs } from "@/components/PageTabs";
import { useOwnProfile, useUserProfile } from "@/hooks/profile/queries";
import type { UserProfile } from "@/types/profile";
import { useSession } from "@/utils/session/store";
import styles from "@/styles/profile.module.scss";
import { Select } from "@/components/FormControls";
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
  const [params, setParams] = useSearchParams();
  if (profile.relation === "stranger") {
    return (
      <article className={styles.profilePage}>
        <ProfileHeader profile={profile} />
        <p className={styles.profileStrangerNote}>Vocês não dividem nenhuma campanha.</p>
      </article>
    );
  }
  const tabs = tabsOf(profile);
  const current = tabs.find(({ key }) => key === params.get("aba"))?.key ?? "sobre";
  return (
    <article className={styles.profilePage}>
      <ProfileHeader profile={profile} />
      <PageTabs
        label="Seções do perfil"
        tabs={tabs.map((tab) => ({ ...tab, to: `?aba=${tab.key}`, current: tab.key === current }))}
      />
      <div className={styles.profileTabSelect}>
        <Select
          aria-label="Seção do perfil"
          value={current}
          options={tabs.map(({ key, label, count }) => ({
            value: key,
            label: count === undefined ? label : `${label} (${count})`,
          }))}
          onChange={(event) => setParams({ aba: event.target.value }, { replace: true })}
        />
      </div>
      <div className={styles.profileTabBody}>
        <TabBody tab={current} profile={profile} />
      </div>
    </article>
  );
}

function Loaded({ query }: { query: UseQueryResult<UserProfile> }) {
  if (query.data) return <ProfileView profile={query.data} />;
  if (query.isError) {
    return (
      <Notice tone="alert" onRetry={() => void query.refetch()}>
        {describeError(query.error)}
      </Notice>
    );
  }
  return <p role="status">Carregando…</p>;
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
