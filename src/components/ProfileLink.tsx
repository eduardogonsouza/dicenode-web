import { Popover } from "@base-ui/react/popover";
import { Avatar } from "@/components/Avatar";
import { ProfileCard, type ProfileContext } from "@/screens/ProfileEdit/components/ProfileCard";
import styles from "@/styles/profile.module.scss";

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
        className={styles.profileLink}
        aria-label={showName ? undefined : `Ver o perfil de ${name}`}
      >
        <Avatar name={name} url={avatarUrl} size="sm" />
        {showName && (
          <span>
            <span className={styles.profileLinkHidden}>Ver o perfil de </span>
            {name}
          </span>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner className={styles.profilePositioner} sideOffset={8}>
          <Popover.Popup className={styles.profilePopup} aria-label={`Perfil de ${name}`}>
            <ProfileCard userId={userId} context={context} />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
