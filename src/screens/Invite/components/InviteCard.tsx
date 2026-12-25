import type { ReactNode } from "react";
import { Link } from "react-router";
import { Avatar } from "@/components/Avatar";
import { CampaignArt } from "@/components/CampaignArt";
import { Logo } from "@/components/Logo";
import { PageTitle } from "@/components/PageHeader";
import { sessionLabel, upcomingSession } from "@/utils/campaigns/session";
import { formatDate, plural } from "@/utils/format";
import type { InvitePreview } from "@/types/campaigns";

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

function groupLine(preview: InvitePreview) {
  const sessionAt = upcomingSession(preview.nextSessionAt);
  return [
    preview.invitedBy && `${preview.invitedBy} convidou você.`,
    preview.players && `${plural(preview.players, "pessoa joga", "pessoas jogam")} no grupo.`,
    sessionAt && `Próxima sessão ${lowerFirst(sessionLabel(sessionAt))}.`,
    preview.expiresAt && `O convite vale até ${formatDate(preview.expiresAt)}.`,
    preview.emailHint && `Enviado para ${preview.emailHint}.`,
  ]
    .filter(Boolean)
    .join(" ");
}

interface InviteCardProps {
  preview: InvitePreview | undefined;
  branded: boolean;
  children: ReactNode;
}

export function InviteCard({ preview, branded, children }: InviteCardProps) {
  const line = preview && groupLine(preview);
  return (
    <main className="relative isolate grid items-end md:items-center min-h-dvh p-3 md:p-6">
      <PageTitle title="Convite para jogar" />
      <div className="absolute inset-0 -z-1 overflow-hidden after:content-[''] after:absolute after:inset-0 after:bg-[#080808b3]">
        <CampaignArt campaign={{ name: "", coverUrl: preview?.coverUrl }} className="size-full" />
      </div>
      <section
        className="grid grid-cols-1 gap-3.5 w-[min(560px,100%)] mx-auto p-5 md:p-8 text-text bg-surface border border-line rounded-lg shadow-lg"
        aria-labelledby="invite-title"
      >
        {branded && (
          <Link
            to="/"
            className="justify-self-start no-underline"
            aria-label="DiceNode, página inicial"
          >
            <Logo tone="paper" />
          </Link>
        )}
        {preview && (
          <p className="m-0 [font:400_var(--text-md)/1.45_var(--font-sans)] text-muted">
            Convite para jogar
          </p>
        )}
        <h1
          id="invite-title"
          className="m-0 [font:700_var(--text-2xl)/1.15_var(--font-sans)] max-md:text-[length:var(--text-nav-title-sm)] tracking-[-0.01em] wrap-anywhere"
        >
          {preview?.campaignName ?? "Convite para jogar"}
        </h1>
        {preview?.campaignDescription && (
          <p className="m-0 max-h-[9lh] overflow-y-auto [font:400_var(--text-md)/1.45_var(--font-sans)] text-pretty whitespace-pre-line wrap-anywhere">
            {preview.campaignDescription}
          </p>
        )}
        {line && (
          <div className="flex items-center gap-2.5">
            {preview.invitedBy && (
              <Avatar name={preview.invitedBy} url={preview.invitedByAvatarUrl} size="md" />
            )}
            <p className="m-0 min-w-0 [font:400_var(--text-sm)/1.35_var(--font-sans)] text-muted wrap-anywhere">
              {line}
            </p>
          </div>
        )}
        {children}
      </section>
    </main>
  );
}
