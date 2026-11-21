import { Menu } from "@base-ui/react/menu";
import { IconBolt, IconChevronUp, IconLogout, IconSettings, IconUser } from "@tabler/icons-react";
import { Link } from "react-router";
import { signOut } from "@/api/auth";
import { buttonClass } from "@/components/Button";
import { Avatar } from "@/components/profile/Avatar";
import { StorageMeter } from "@/components/StorageMeter";
import { useOwnProfile } from "@/hooks/profile/queries";
import { accountSummary } from "@/utils/shell/accountSummary";
import { useSession } from "@/utils/session/store";
import styles from "@/styles/account.module.scss";

const ROLE_LABELS = { master: "Mestre", player: "Jogador(a)" };

interface AccountMenuProps {
  folded: boolean;
  narrow: boolean;
}

function placement({ folded, narrow }: AccountMenuProps) {
  if (narrow) return { side: "bottom", align: "end" } as const;
  if (folded) return { side: "right", align: "end" } as const;
  return { side: "top", align: "start" } as const;
}

export function AccountMenu({ folded, narrow }: AccountMenuProps) {
  const session = useSession();
  const { data: profile } = useOwnProfile();
  const name = session?.profile.displayName ?? session?.profile.email ?? "Sem nome";
  const summary = accountSummary(profile?.campaigns, profile?.stats?.naturalTwenties);
  const details = [profile?.pronouns, profile?.discord].filter(Boolean).join(" · ");
  const compact = folded || narrow;
  const { side, align } = placement({ folded, narrow });

  return (
    <Menu.Root>
      <Menu.Trigger className={styles.accountTrigger}>
        <span aria-hidden="true">
          <Avatar name={name} url={profile?.avatarUrl} size="md" />
        </span>
        <span className={compact ? styles.accountHidden : styles.accountTriggerText}>
          <span className={styles.accountTriggerName}>
            <span className={styles.accountHidden}>Conta de </span>
            {name}
          </span>
          {!compact && profile?.pronouns && (
            <span className={styles.accountTriggerPronouns}>{profile.pronouns}</span>
          )}
        </span>
        {!compact && <IconChevronUp aria-hidden="true" className={styles.accountTriggerArrow} />}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner
          side={side}
          align={align}
          sideOffset={10}
          className={styles.accountPositioner}
        >
          <Menu.Popup className={styles.accountPopup}>
            <div className={styles.accountHead}>
              <span className={styles.accountPhoto}>
                <Avatar name={name} url={profile?.avatarUrl} size="lg" />
              </span>
              <div className={styles.accountWho}>
                <p className={styles.accountName}>{name}</p>
                {details && <p className={styles.accountDetails}>{details}</p>}
                {summary.roles.length > 0 && (
                  <p className={styles.accountRoles}>
                    {summary.roles.map((role) => (
                      <span key={role} className={styles.accountRole} data-role={role}>
                        {ROLE_LABELS[role]}
                      </span>
                    ))}
                  </p>
                )}
              </div>
            </div>
            {folded && !narrow && (
              <dl className={styles.accountNumbers}>
                <div>
                  <dt>Mestrou</dt>
                  <dd>{summary.mastered}</dd>
                </div>
                <div>
                  <dt>Jogou</dt>
                  <dd>{summary.played}</dd>
                </div>
                <div>
                  <dt>20 natural</dt>
                  <dd>{summary.naturalTwenties}</dd>
                </div>
              </dl>
            )}
            {narrow && <StorageMeter variant="panel" />}
            <Menu.LinkItem
              closeOnClick
              render={<Link to="/perfil" />}
              className={buttonClass("ink", styles.accountMain)}
            >
              <IconUser aria-hidden="true" />
              Ver meu perfil
            </Menu.LinkItem>
            <Menu.LinkItem
              closeOnClick
              render={<Link to="/configuracoes" />}
              className={styles.accountItem}
            >
              <IconSettings aria-hidden="true" />
              Configurações
            </Menu.LinkItem>
            <Menu.LinkItem
              closeOnClick
              render={<Link to="/guest" />}
              className={styles.accountItem}
            >
              <IconBolt aria-hidden="true" />
              Mesa rápida
            </Menu.LinkItem>
            <Menu.Item className={styles.accountItem} onClick={() => void signOut()}>
              <IconLogout aria-hidden="true" />
              Sair
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
