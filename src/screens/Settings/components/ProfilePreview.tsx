import { IconLock } from "@tabler/icons-react";
import { useState } from "react";
import { Avatar } from "@/components/Avatar";
import { Choice } from "@/components/PaperControls";
import type { UserProfile } from "@/types/profile";
import { plural } from "@/utils/format";
import { EXPERIENCE, PRIVACY_ROWS } from "@/utils/profile/options";
import type { VisibilityField } from "@/utils/profile/sections";

const VIEWERS = [
  { value: "members", label: "Jogador" },
  { value: "masters", label: "Mestre" },
] as const;

type Viewer = (typeof VIEWERS)[number]["value"];

const VALUES: Record<VisibilityField, (profile: UserProfile) => string | undefined> = {
  stats: ({ stats }) => stats && plural(stats.rolls, "rolagem", "rolagens"),
  campaigns: ({ campaigns }) =>
    campaigns?.length ? plural(campaigns.length, "campanha", "campanhas") : undefined,
  discord: ({ discord }) => discord,
  play: ({ experience }) => EXPERIENCE.find(({ value }) => value === experience)?.label,
  about: ({ bio }) => bio,
  showcase: ({ agents }) =>
    agents
      ?.filter(({ showcased }) => showcased)
      .map(({ name }) => name)
      .join(", "),
};

function limitsOf({ limits }: UserProfile) {
  return limits && [...limits.lines, ...limits.veils].join(", ");
}

interface PreviewLineProps {
  label: string;
  value: string | undefined;
  visible: boolean;
}

function PreviewLine({ label, value, visible }: PreviewLineProps) {
  return (
    <div className="grid gap-0.5 [font:600_var(--text-md)/1.45_var(--font-sans)]">
      <dt className="[font:400_var(--text-sm)/1.45_var(--font-sans)] text-muted">{label}</dt>
      {visible ? (
        <dd className="m-0 wrap-anywhere">{value || "Nada preenchido"}</dd>
      ) : (
        <dd className="flex items-center gap-2 m-0 font-medium text-muted">
          <IconLock className="flex-none size-[1.3em]" aria-hidden="true" />
          Não aparece
        </dd>
      )}
    </div>
  );
}

export function ProfilePreview({ profile }: { profile: UserProfile }) {
  const [viewer, setViewer] = useState<Viewer>("members");
  const name = profile.displayName ?? "Sem nome";
  const visibility = profile.editable?.visibility;
  const canSee = (field: VisibilityField) =>
    visibility?.[field] === "members" ||
    (viewer === "masters" && visibility?.[field] === "masters");
  return (
    <aside
      className="grid grid-cols-[minmax(0,1fr)] content-start gap-3.5 p-3.5 bg-bg border border-line rounded-md"
      aria-label="Prévia do perfil"
    >
      <div className="flex items-center justify-between gap-2 [&>[role=group]]:flex-none">
        <span className="[font:400_var(--text-sm)/1.45_var(--font-sans)] text-muted">
          Seu perfil visto por
        </span>
        <Choice label="Ver como" value={viewer} options={VIEWERS} onChange={setViewer} />
      </div>
      <div className="flex items-center gap-2 [&>[data-profile-avatar]]:[--size:52px]">
        <Avatar name={name} url={profile.avatarUrl} size="md" />
        <h3 className="min-w-0 m-0 [font:700_var(--text-control)/1.2_var(--font-sans)] wrap-anywhere">
          {name}
        </h3>
      </div>
      <dl className="grid grid-cols-[minmax(0,1fr)] gap-3.5 m-0" aria-live="polite">
        {PRIVACY_ROWS.map(({ field, title }) => (
          <PreviewLine
            key={field}
            label={title}
            value={VALUES[field](profile)}
            visible={canSee(field)}
          />
        ))}
        <PreviewLine
          label="Limites de conteúdo"
          value={limitsOf(profile)}
          visible={viewer === "masters"}
        />
      </dl>
    </aside>
  );
}
