import type { UseQueryResult } from "@tanstack/react-query";
import { Navigate, useLocation, useParams, useSearchParams } from "react-router";
import { describeError } from "@/api/describeError";
import { LoadingScreen } from "@/components/LoadingScreen";
import { Notice } from "@/components/Notice";
import { PageTabs } from "@/components/PageTabs";
import { useOwnProfile, useUserProfile } from "@/hooks/profile/queries";
import type { UserProfile } from "@/types/profile";
import { EDIT_PARAM, toEditKey, type EditKey } from "@/utils/profile/sections";
import { useSession } from "@/utils/session/store";
import { AboutTab } from "./components/AboutTab";
import { AgentsTab } from "./components/AgentsTab";
import { CampaignsTab } from "./components/CampaignsTab";
import { ProfileHeader } from "./components/ProfileHeader";
import { RollsTab } from "./components/RollsTab";
import { SectionEditor } from "./components/SectionEditor";
import type { ReactNode } from "react";

function tabsOf({ campaigns, agents, stats }: UserProfile) {
  return [
    { key: "sobre", label: "Sobre" },
    ...(campaigns ? [{ key: "campanhas", label: "Campanhas", count: campaigns.length }] : []),
    ...(agents ? [{ key: "agentes", label: "Agentes", count: agents.length }] : []),
    ...(stats ? [{ key: "rolagens", label: "Rolagens" }] : []),
  ];
}

interface TabBodyProps {
  tab: string;
  profile: UserProfile;
  editing: EditKey | null;
}

function TabBody({ tab, profile, editing }: TabBodyProps) {
  switch (tab) {
    case "campanhas":
      return <CampaignsTab campaigns={profile.campaigns ?? []} />;
    case "agentes":
      return editing === "vitrine" ? (
        <SectionEditor section={editing} profile={profile} />
      ) : (
        <AgentsTab profile={profile} />
      );
    case "rolagens":
      return <RollsTab profile={profile} />;
    default:
      return <AboutTab profile={profile} editing={editing} />;
  }
}

function ProfileView({ profile }: { profile: UserProfile }) {
  const [params] = useSearchParams();
  if (profile.relation === "stranger") {
    return (
      <ProfileSheet>
        <ProfileHeader profile={profile} />
        <p className="mx-5.5 [font:400_var(--text-control)/1.4_var(--font-sans)] text-muted max-md:mx-4">
          Vocês não dividem nenhuma campanha.
        </p>
      </ProfileSheet>
    );
  }
  const tabs = tabsOf(profile);
  const editing = profile.relation === "self" ? toEditKey(params.get(EDIT_PARAM)) : null;
  const asked = tabs.find(({ key }) => key === params.get("aba"))?.key ?? "sobre";
  const current = editing === "vitrine" ? "agentes" : asked;
  return (
    <ProfileSheet>
      <ProfileHeader profile={profile} editing={editing === "identidade"} />
      {editing === "identidade" && (
        <div className="mx-5.5 max-md:mx-4">
          <SectionEditor section={editing} profile={profile} />
        </div>
      )}
      <PageTabs
        label="Seções do perfil"
        tabs={tabs.map(({ key, ...tab }) => ({
          ...tab,
          to: `?aba=${key}`,
          current: key === current,
        }))}
      />
      <div className="mx-5.5 grid grid-cols-1 gap-3.5 max-md:mx-4">
        <TabBody tab={current} profile={profile} editing={editing} />
      </div>
    </ProfileSheet>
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

export function ProfileEditRedirect() {
  const section = toEditKey(useLocation().hash.slice(1)) ?? "identidade";
  return <Navigate to={`/perfil?${EDIT_PARAM}=${section}`} replace />;
}

export function ProfilePage() {
  const { userId } = useParams();
  const myId = useSession()?.profile.id;
  if (!userId) return <OwnProfile />;
  if (userId === myId) return <Navigate to="/perfil" replace />;
  return <OtherProfile userId={userId} />;
}

function ProfileSheet({ children }: { children: ReactNode }) {
  return (
    <article className="grid grid-cols-1 gap-4.5 content-start pb-5.5 text-text bg-surface [box-shadow:var(--shadow-md)] [&>nav]:mx-5.5 max-md:shadow-none max-md:[&>[aria-haspopup]]:w-[calc(100%-32px)] max-md:[&>[aria-haspopup]]:mx-4">
      {children}
    </article>
  );
}
