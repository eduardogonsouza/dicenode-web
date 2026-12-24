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
      <Menu.Trigger className="flex items-center gap-2.5 min-w-0 min-h-11 p-0.5 text-text text-left bg-transparent border-0 rounded-md cursor-pointer hover:bg-hover focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2">
        <span aria-hidden="true">
          <Avatar name={name} url={profile?.avatarUrl} size="md" />
        </span>
        <span
          className={
            compact
              ? "absolute w-px h-px overflow-hidden [clip-path:inset(50%)] whitespace-nowrap"
              : "grid flex-1 min-w-0"
          }
        >
          <span className="truncate [font:700_var(--text-lg)/1.25_var(--font-sans)]">
            <span className="absolute w-px h-px overflow-hidden [clip-path:inset(50%)] whitespace-nowrap">
              Conta de{" "}
            </span>
            {name}
          </span>
          {!compact && profile?.pronouns && (
            <span className="[font:500_var(--text-sm)/1.3_var(--font-sans)] text-muted">
              {profile.pronouns}
            </span>
          )}
        </span>
        {!compact && (
          <IconChevronUp
            aria-hidden="true"
            className="flex-none size-[18px] text-muted in-data-popup-open:rotate-180"
          />
        )}
      </Menu.Trigger>
      <MenuPopup side={side} align={align} sideOffset={10} className="grid gap-1 w-[280px]">
        <div className="flex gap-3.5 items-start pt-3 px-3 pb-2">
          <span className="relative flex-none [&>span]:w-[60px] [&>span]:h-20 [&>span]:rounded-(--radius-xs) before:content-[''] before:absolute before:-top-2 before:left-1/2 before:z-1 before:w-2.5 before:h-[22px] before:border-2 before:border-line-strong before:rounded-(--radius-pill) before:[translate:-50%_0]">
            <Avatar name={name} url={profile?.avatarUrl} size="lg" />
          </span>
          <div className="grid gap-1 min-w-0 [&_p]:m-0">
            <p className="[font:700_var(--text-display-sm)/1.25_var(--font-sans)] wrap-anywhere">
              {name}
            </p>
            {details && (
              <p className="[font:500_var(--text-md)/1.35_var(--font-sans)] text-muted wrap-anywhere">
                {details}
              </p>
            )}
            {summary.roles.length > 0 && (
              <p className="flex flex-wrap gap-1.5">
                {summary.roles.map((role) => (
                  <span
                    key={role}
                    className="py-0.5 px-1.5 [font:600_var(--text-xs)/1.3_var(--font-sans)] text-text border border-line-strong rounded-sm data-[role=master]:bg-raised"
                    data-role={role}
                  >
                    {ROLE_LABELS[role]}
                  </span>
                ))}
              </p>
            )}
          </div>
        </div>
        {folded && !narrow && (
          <dl className="grid grid-cols-[repeat(3,1fr)] mt-0 mx-3 mb-1.5 py-2.5 px-0 border-y border-line [&_div]:grid [&_div]:gap-0.5 [&_div]:text-center [&_dt]:[font:600_var(--text-xs)/1.3_var(--font-sans)] [&_dt]:text-muted [&_dd]:m-0 [&_dd]:[font:700_var(--text-xl)/1.2_var(--font-sans)]">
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
          className={buttonClass(
            "primary",
            "mt-1 mx-2 mb-1.5 justify-center data-highlighted:outline-2 data-highlighted:outline-solid data-highlighted:outline-brand data-highlighted:outline-offset-2",
          )}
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
