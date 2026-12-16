import { Menu } from "@base-ui/react/menu";
import { IconBolt, IconChevronUp, IconLogout, IconSettings, IconUser } from "@tabler/icons-react";
import { Link } from "react-router";
import { signOut } from "@/api/auth";
import { buttonClass } from "@/components/Button";
import { Avatar } from "@/components/Avatar";
import { MenuItem, MenuLinkItem, MenuPopup } from "@/components/Menu";
import { StorageMeter } from "@/components/StorageMeter";
import { useOwnProfile } from "@/hooks/profile/queries";
import { accountSummary } from "@/utils/shell/accountSummary";
import { useSession } from "@/utils/session/store";
import { SHELL_FOCUS } from "../shellClasses";

const TRIGGER = `flex items-center gap-2.5 min-w-0 min-h-11 p-0.5 text-text text-left bg-transparent border-0 rounded-md cursor-pointer hover:bg-hover ${SHELL_FOCUS}`;

const HIDDEN = "absolute w-px h-px overflow-hidden [clip-path:inset(50%)] whitespace-nowrap";

const TRIGGER_TEXT = "grid flex-1 min-w-0";

const TRIGGER_NAME = "truncate [font:700_var(--text-lg)/1.25_var(--font-sans)]";

const TRIGGER_PRONOUNS = "[font:500_var(--text-sm)/1.3_var(--font-sans)] text-muted";

const TRIGGER_ARROW = "flex-none size-[18px] text-muted in-data-popup-open:rotate-180";

const POPUP = "grid gap-1 w-[280px]";

const HEAD = "flex gap-3.5 items-start pt-3 px-3 pb-2";

const PHOTO =
  "relative flex-none [&>span]:w-[60px] [&>span]:h-20 [&>span]:rounded-(--radius-xs) before:content-[''] before:absolute before:-top-2 before:left-1/2 before:z-1 before:w-2.5 before:h-[22px] before:border-2 before:border-line-strong before:rounded-(--radius-pill) before:[translate:-50%_0]";

const WHO = "grid gap-1 min-w-0 [&_p]:m-0";

const NAME = "[font:700_var(--text-display-sm)/1.25_var(--font-sans)] wrap-anywhere";

const DETAILS = "[font:500_var(--text-md)/1.35_var(--font-sans)] text-muted wrap-anywhere";

const ROLES = "flex flex-wrap gap-1.5";

const ROLE =
  "py-0.5 px-1.5 [font:600_var(--text-xs)/1.3_var(--font-sans)] text-text border border-line-strong rounded-sm data-[role=master]:bg-raised";

const NUMBERS = [
  "grid grid-cols-[repeat(3,1fr)] mt-0 mx-3 mb-1.5 py-2.5 px-0 border-y border-line",
  "[&_div]:grid [&_div]:gap-0.5 [&_div]:text-center",
  "[&_dt]:[font:600_var(--text-xs)/1.3_var(--font-sans)] [&_dt]:text-muted",
  "[&_dd]:m-0 [&_dd]:[font:700_var(--text-xl)/1.2_var(--font-sans)]",
].join(" ");

const MAIN_LINK =
  "mt-1 mx-2 mb-1.5 justify-center data-highlighted:outline-2 data-highlighted:outline-solid data-highlighted:outline-brand data-highlighted:outline-offset-2";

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
      <Menu.Trigger className={TRIGGER}>
        <span aria-hidden="true">
          <Avatar name={name} url={profile?.avatarUrl} size="md" />
        </span>
        <span className={compact ? HIDDEN : TRIGGER_TEXT}>
          <span className={TRIGGER_NAME}>
            <span className={HIDDEN}>Conta de </span>
            {name}
          </span>
          {!compact && profile?.pronouns && (
            <span className={TRIGGER_PRONOUNS}>{profile.pronouns}</span>
          )}
        </span>
        {!compact && <IconChevronUp aria-hidden="true" className={TRIGGER_ARROW} />}
      </Menu.Trigger>
      <MenuPopup side={side} align={align} sideOffset={10} className={POPUP}>
        <div className={HEAD}>
          <span className={PHOTO}>
            <Avatar name={name} url={profile?.avatarUrl} size="lg" />
          </span>
          <div className={WHO}>
            <p className={NAME}>{name}</p>
            {details && <p className={DETAILS}>{details}</p>}
            {summary.roles.length > 0 && (
              <p className={ROLES}>
                {summary.roles.map((role) => (
                  <span key={role} className={ROLE} data-role={role}>
                    {ROLE_LABELS[role]}
                  </span>
                ))}
              </p>
            )}
          </div>
        </div>
        {folded && !narrow && (
          <dl className={NUMBERS}>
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
          className={buttonClass("primary", MAIN_LINK)}
        >
          <IconUser aria-hidden="true" />
          Ver meu perfil
        </Menu.LinkItem>
        <MenuLinkItem closeOnClick render={<Link to="/configuracoes" />}>
          <IconSettings aria-hidden="true" />
          Configurações
        </MenuLinkItem>
        <MenuLinkItem closeOnClick render={<Link to="/guest" />}>
          <IconBolt aria-hidden="true" />
          Mesa rápida, sem campanha
        </MenuLinkItem>
        <MenuItem onClick={() => void signOut()}>
          <IconLogout aria-hidden="true" />
          Sair da conta
        </MenuItem>
      </MenuPopup>
    </Menu.Root>
  );
}
