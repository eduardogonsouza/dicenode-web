import { IconEye } from "@tabler/icons-react";
import { useState } from "react";
import { Choice } from "@/components/PaperControls";
import { ProfileCardView } from "@/components/profile/ProfileCard";
import type { UserProfile } from "@/types/profile";
import { visibleTo } from "@/utils/profile/display";
import styles from "@/styles/profile.module.scss";

const VIEWERS = [
  { value: "member", label: "Membro" },
  { value: "master", label: "Mestre" },
] as const;

export function ProfilePreview({ profile }: { profile: UserProfile }) {
  const [relation, setRelation] = useState<(typeof VIEWERS)[number]["value"]>("member");
  return (
    <aside className={styles.profileEditPreview} aria-label="Prévia do perfil">
      <span className={styles.profileEditPreviewTitle}>
        <IconEye aria-hidden="true" />
        Como outras pessoas veem
      </span>
      <Choice label="Ver como" value={relation} options={VIEWERS} onChange={setRelation} />
      <div className={styles.profileEditPreviewCard}>
        <ProfileCardView profile={visibleTo(profile, relation)} />
      </div>
    </aside>
  );
}
