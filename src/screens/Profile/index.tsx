import type { UseQueryResult } from "@tanstack/react-query";
import { Navigate, useLocation, useParams, useSearchParams } from "react-router";
import { describeError } from "@/api/describeError";
import { LoadingScreen } from "@/components/LoadingScreen";
import { Notice } from "@/components/Notice";
import { PageTitle } from "@/components/PageHeader";
import { PageTabs } from "@/components/PageTabs";
import { useOwnProfile, useUserProfile } from "@/hooks/profile/queries";
import type { UserProfile } from "@/types/profile";
import { EDIT_PARAM, toEditKey, type EditKey } from "@/utils/profile/sections";
import { useSession } from "@/utils/session/store";
import { AboutMeCard, HowIPlayCard, LimitsCard } from "./components/AboutCards";
import { AgentsTab } from "./components/AgentsTab";
import { CampaignsTab } from "./components/CampaignsTab";
import { ProfileHeader } from "./components/ProfileHeader";
import { RollsTab } from "./components/RollsTab";
import { SectionEditor } from "./components/SectionEditor";

interface ProfilePartProps {
  profile: UserProfile;
  editing: EditKey | null;
}

function ProfileGrid({ profile, editing }: ProfilePartProps) {
  const own = profile.relation === "self";
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-2 gap-4 md:[&>:only-child]:col-span-2">
      {editing === "sobre" ? (
        <SectionEditor section={editing} profile={profile} />
      ) : (
        <AboutMeCard profile={profile} own={own} />
      )}
      {profile.campaigns && <CampaignsTab campaigns={profile.campaigns} own={own} />}
      {editing === "jogo" ? (
        <SectionEditor section={editing} profile={profile} />
      ) : (
        <HowIPlayCard profile={profile} own={own} />
      )}
      {editing === "limites" ? (
        <SectionEditor section={editing} profile={profile} />
      ) : (
        <LimitsCard profile={profile} own={own} />
      )}
    </div>
  );
}

function tabsOf({ agents, stats }: UserProfile) {
  return [
    ...(agents ? [{ key: "agentes", label: "Agentes", count: agents.length }] : []),
    ...(stats ? [{ key: "rolagens", label: "Rolagens" }] : []),
  ];
}

function ProfileTabs({ profile, editing }: ProfilePartProps) {
  const [params] = useSearchParams();
  const tabs = tabsOf(profile);
  const asked = tabs.find(({ key }) => key === params.get("aba")) ?? tabs[0];
  if (editing === "vitrine") return <SectionEditor section={editing} profile={profile} />;
  if (!asked) return null;
  return (
    <>
      <PageTabs
        label="Seções do perfil"
        tabs={tabs.map(({ key, ...tab }) => ({
          ...tab,
          to: `?aba=${key}`,
          current: key === asked.key,
        }))}
      />
      {asked.key === "agentes" ? <AgentsTab profile={profile} /> : <RollsTab profile={profile} />}
    </>
  );
}

function ProfileView({ profile }: { profile: UserProfile }) {
  const [params] = useSearchParams();
  const editing = profile.relation === "self" ? toEditKey(params.get(EDIT_PARAM)) : null;
  return (
    <article className="w-full max-w-[1060px] mx-auto text-text">
      <PageTitle title="Perfil" />
      <ProfileHeader profile={profile} editing={editing === "identidade"} />
      {profile.relation === "stranger" ? (
        <p className="mx-1 md:mx-6 my-0 [font:400_var(--text-control)/1.4_var(--font-sans)] text-muted">
          Vocês não dividem nenhuma campanha.
        </p>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          {editing === "identidade" && <SectionEditor section={editing} profile={profile} />}
          <ProfileGrid profile={profile} editing={editing} />
          <ProfileTabs profile={profile} editing={editing} />
        </div>
      )}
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
