import { IconBolt, IconLogout, IconSettings, IconUser } from "@tabler/icons-react";
import { Link } from "react-router";
import { signOut } from "@/api/auth";
import { Dialog } from "@/components/Dialog";
import { StorageMeter } from "@/components/StorageMeter";
import type { Campaign } from "@/types/campaigns";
import type { NavNote } from "@/utils/shell/campaignNav";
import { CampaignSwitcher } from "./CampaignSwitcher";
import { SHELL_FOCUS, SHELL_SECTION } from "../shellClasses";

const SHEET = "grid gap-3.5";

const SHEET_LIST = "grid gap-0.5";

const SHEET_ITEM = [
  "flex items-center gap-3 w-full min-h-11 px-3 [font:600_var(--text-lg)/1.2_var(--font-sans)] text-text text-left no-underline bg-transparent border-0 rounded-md cursor-pointer",
  "[&_svg]:flex-none [&_svg]:size-5 not-aria-[current=page]:[&_svg]:text-muted",
  "hover:not-aria-[current=page]:bg-hover",
  "aria-[current=page]:bg-brand-soft aria-[current=page]:shadow-[inset_0_0_0_1px_var(--brand)] aria-[current=page]:[&_svg]:text-brand-ink",
  SHELL_FOCUS,
].join(" ");

interface MoreSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaign: Campaign | null;
  onCloseCampaign: () => void;
  notes: readonly NavNote[];
  recent: readonly NavNote[];
  current: string | null;
}

export function MoreSheet({
  open,
  onOpenChange,
  campaign,
  onCloseCampaign,
  notes,
  recent,
  current,
}: MoreSheetProps) {
  const close = () => onOpenChange(false);
  const link = (to: string, label: string, Glyph: NavNote["icon"], key?: string) => (
    <Link
      key={key ?? to}
      to={to}
      className={SHEET_ITEM}
      aria-current={key && current === key ? "page" : undefined}
      onClick={close}
    >
      <Glyph aria-hidden="true" />
      {label}
    </Link>
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Menu">
      <div className={SHEET}>
        {campaign && <CampaignSwitcher campaign={campaign} onClose={onCloseCampaign} />}
        <nav className={SHEET_LIST} aria-label="Mais páginas">
          {notes.map((note) => link(note.to, note.label, note.icon, note.key))}
          {recent.length > 0 && <p className={SHELL_SECTION}>Recentes</p>}
          {recent.map((note) => link(note.to, note.label, note.icon))}
        </nav>
        <StorageMeter variant="panel" />
        <div className={SHEET_LIST}>
          {link("/perfil", "Ver meu perfil", IconUser)}
          {link("/configuracoes", "Configurações", IconSettings)}
          {link("/guest", "Mesa rápida, sem campanha", IconBolt)}
          <button type="button" className={SHEET_ITEM} onClick={() => void signOut()}>
            <IconLogout aria-hidden="true" />
            Sair da conta
          </button>
        </div>
      </div>
    </Dialog>
  );
}
