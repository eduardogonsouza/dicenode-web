import { useState } from "react";
import { Link, useLocation } from "react-router";
import { describeError } from "@/api/describeError";
import { buttonClass } from "@/components/Button";
import { LoadingScreen } from "@/components/LoadingScreen";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { useLeaveWarning } from "@/hooks/browser";
import { useOwnProfile } from "@/hooks/profile/queries";
import type { UserProfile } from "@/types/profile";
import {
  hasUnsavedDraft,
  previewProfile,
  savedBody,
  type DraftSection,
  type Drafts,
  type SectionBodies,
  type SectionProps,
} from "@/utils/profile/sections";
import { AboutSection } from "./components/AboutSection";
import { EDIT_SECTIONS, EditNav } from "./components/EditNav";
import { IdentitySection } from "./components/IdentitySection";
import { LimitsSection } from "./components/LimitsSection";
import { PlaySection } from "./components/PlaySection";
import { ProfilePreview } from "./components/ProfilePreview";
import { ShowcaseSection } from "./components/ShowcaseSection";

const PROFILE_EDIT =
  "grid lg:[grid-template-columns:200px_minmax(0,1fr)_290px] md:max-lg:[grid-template-columns:200px_minmax(0,1fr)] max-md:grid-cols-1 gap-4.5 items-start";

function Editor({ profile }: { profile: UserProfile }) {
  const { hash } = useLocation();
  const current = EDIT_SECTIONS.find(({ key }) => `#${key}` === hash)?.key ?? "identidade";
  const [drafts, setDrafts] = useState<Drafts>({});
  useLeaveWarning(hasUnsavedDraft(profile, drafts));

  const sectionProps = <S extends DraftSection>(section: S): SectionProps<S> => ({
    profile,
    value: (drafts[section] ?? savedBody(section, profile)) as SectionBodies[S],
    onChange: (value) => setDrafts((previous) => ({ ...previous, [section]: value })),
    onSaved: () => setDrafts((previous) => ({ ...previous, [section]: undefined })),
  });

  return (
    <>
      <PageHeader
        title="Editar perfil"
        actions={
          <Link to="/perfil" className={buttonClass("secondary")}>
            Ver meu perfil
          </Link>
        }
      />
      <div className={PROFILE_EDIT}>
        <EditNav current={current} />
        <div>
          {current === "identidade" && <IdentitySection {...sectionProps("identity")} />}
          {current === "sobre" && <AboutSection {...sectionProps("about")} />}
          {current === "jogo" && <PlaySection {...sectionProps("play")} />}
          {current === "limites" && <LimitsSection {...sectionProps("limits")} />}
          {current === "vitrine" && <ShowcaseSection {...sectionProps("showcase")} />}
        </div>
        <ProfilePreview profile={previewProfile(profile, drafts)} />
      </div>
    </>
  );
}

export function ProfileEditPage() {
  const query = useOwnProfile();
  if (query.data) {
    return <Editor profile={query.data} />;
  }
  if (query.isError) {
    return (
      <Notice tone="alert" onRetry={() => void query.refetch()}>
        {describeError(query.error)}
      </Notice>
    );
  }
  return <LoadingScreen label="Abrindo o perfil…" contained />;
}
