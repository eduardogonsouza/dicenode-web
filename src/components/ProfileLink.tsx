import { Popover } from "@base-ui/react/popover";
import { Avatar } from "@/components/Avatar";
import { ProfileCard, type ProfileContext } from "@/screens/ProfileEdit/components/ProfileCard";

interface ProfileLinkProps {
  userId: string;
  name: string;
  avatarUrl?: string | null;
  context?: ProfileContext;
  showName?: boolean;
}

export function ProfileLink({
  userId,
  name,
  avatarUrl,
  context,
  showName = true,
}: ProfileLinkProps) {
  return (
    <Popover.Root>
      <Popover.Trigger
        className="inline-flex items-center gap-2 min-w-0 p-0 font-bold text-left [background:none] hover:[&_span:last-child:not([data-profile-avatar])]:underline"
        aria-label={showName ? undefined : `Ver o perfil de ${name}`}
      >
        <Avatar name={name} url={avatarUrl} size="sm" />
        {showName && (
          <span>
            <span className="absolute w-[1px] h-[1px] overflow-hidden [clip-path:inset(50%)] whitespace-nowrap">
              Ver o perfil de{" "}
            </span>
            {name}
          </span>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner className="z-30" sideOffset={8}>
          <Popover.Popup
            className="w-[min(330px,100vw_-_32px)] max-h-[var(--available-height,75dvh)] overflow-y-auto text-text bg-bg border border-solid border-line rounded-lg [box-shadow:var(--shadow-lg)]"
            aria-label={`Perfil de ${name}`}
          >
            <ProfileCard userId={userId} context={context} />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
