import type { ComponentProps, ReactNode } from "react";
import { Avatar } from "@/components/Avatar";
import { LogoMark } from "@/components/Logo";
import { SceneCanvas } from "@/components/SceneCanvas";
import { useMembers } from "@/hooks/campaigns/queries";
import { parseScene } from "@/utils/tabletop/model/schema";

const EMPTY_SCENE = parseScene({ id: "aguardando", name: "" });

interface WaitingRoomProps {
  title: string;
  message: string;
  coverUrl?: string | null;
  children?: ReactNode;
}

export function WaitingRoom({ title, message, coverUrl, children }: WaitingRoomProps) {
  return (
    <div className="relative col-start-1 row-start-1 grid place-items-center min-w-0 min-h-0 overflow-y-auto wrap-anywhere">
      {coverUrl ? (
        <img
          className="absolute inset-0 size-full object-cover opacity-30 mask-[radial-gradient(circle_at_center,#000_10%,transparent_75%)]"
          src={coverUrl}
          alt=""
          draggable={false}
        />
      ) : (
        <SceneCanvas
          className="absolute inset-0 size-full"
          scene={EMPTY_SCENE}
          audience="players"
          label="Mesa vazia"
          cover
        />
      )}
      <WaitingText role="status">
        <LogoMark className="size-14 text-brand-ink" />
        <h1>{title}</h1>
        <p className="text-balance">{message}</p>
        {children}
      </WaitingText>
    </div>
  );
}

export function WaitingPeople({
  campaignId,
  present,
}: {
  campaignId: string;
  present: readonly string[];
}) {
  const members = useMembers(campaignId);
  const players = (members.data ?? []).filter(({ role }) => role === "player");
  if (players.length === 0) return null;
  return (
    <ul
      className="flex flex-wrap justify-center gap-x-5 gap-y-4 m-0 mt-4 p-0 list-none [&_[data-profile-avatar]]:[--size:64px]"
      aria-label="Quem está na mesa"
    >
      {players.map(({ userId, displayName, avatarUrl }) => {
        const here = present.includes(userId);
        const name = displayName ?? "Sem nome";
        return (
          <li
            key={userId}
            className="grid justify-items-center gap-1 w-[92px] not-data-here:[&_[data-profile-avatar]]:opacity-45"
            data-here={here || undefined}
          >
            <Avatar name={name} url={avatarUrl} size="md" />
            <strong className="mt-1 max-w-full truncate [font:700_var(--text-md)/1.3_var(--font-sans)] text-text">
              {name}
            </strong>
            <span className="[font:500_var(--text-sm)/1.3_var(--font-sans)] text-muted">
              {here ? "Na sala" : "A caminho"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function WaitingText({ children, ...props }: ComponentProps<"div">) {
  return (
    <div
      className="relative grid justify-items-center gap-2.5 max-w-[44ch] p-6 text-center [&_h1]:m-0 [&_h1]:[font:800_clamp(var(--text-2xl),3vw,var(--text-roll))/1.1_var(--font-sans)] [&_h1]:tracking-[-0.015em] [&_h1]:text-balance [&_p]:m-0 [&_p:not(.text-balance)]:text-pretty [&_p]:[font:400_var(--text-md)/1.6_var(--font-sans)] [&_p]:text-muted"
      {...props}
    >
      {children}
    </div>
  );
}
