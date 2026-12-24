import { IconEye } from "@tabler/icons-react";
import { useState } from "react";
import { Choice } from "@/components/PaperControls";
import { ProfileCardView } from "./ProfileCard";
import type { UserProfile } from "@/types/profile";
import { visibleTo } from "@/utils/profile/display";

const VIEWERS = [
  { value: "member", label: "Membro" },
  { value: "master", label: "Mestre" },
] as const;

export function ProfilePreview({ profile }: { profile: UserProfile }) {
  const [relation, setRelation] = useState<(typeof VIEWERS)[number]["value"]>("member");
  return (
    <aside
      className="lg:sticky lg:top-4 max-lg:static md:max-lg:col-span-full grid gap-2.5 p-3 bg-raised [&>div[role=group]]:bg-surface"
      aria-label="Prévia do perfil"
    >
      <span className="flex gap-1.5 items-center [font:400_var(--text-sm)/1.3_var(--font-sans)] text-muted [&_svg]:w-[15px] [&_svg]:h-[15px] [&_svg]:flex-none">
        <IconEye aria-hidden="true" />
        Como outras pessoas veem
      </span>
      <Choice label="Ver como" value={relation} options={VIEWERS} onChange={setRelation} />
      <div className="text-text bg-bg">
        <ProfileCardView profile={visibleTo(profile, relation)} />
      </div>
    </aside>
  );
}
