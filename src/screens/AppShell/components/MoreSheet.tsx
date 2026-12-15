import { IconBolt, IconLogout, IconSettings, IconUser } from "@tabler/icons-react";
import { Link } from "react-router";
import { signOut } from "@/api/auth";
import { Dialog } from "@/components/Dialog";
import { StorageMeter } from "@/components/StorageMeter";
import type { Campaign } from "@/types/campaigns";
import type { NavNote } from "@/utils/shell/campaignNav";
import styles from "@/styles/pages.module.scss";
import { CampaignSwitcher } from "./CampaignSwitcher";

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
      className={styles.appShellSheetItem}
      aria-current={key && current === key ? "page" : undefined}
      onClick={close}
    >
      <Glyph aria-hidden="true" />
      {label}
    </Link>
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Menu">
      <div className={styles.appShellSheet}>
        {campaign && <CampaignSwitcher campaign={campaign} onClose={onCloseCampaign} />}
        <nav className={styles.appShellSheetList} aria-label="Mais páginas">
          {notes.map((note) => link(note.to, note.label, note.icon, note.key))}
          {recent.length > 0 && <p className={styles.appShellSection}>Recentes</p>}
          {recent.map((note) => link(note.to, note.label, note.icon))}
        </nav>
        <StorageMeter variant="panel" />
        <div className={styles.appShellSheetList}>
          {link("/perfil", "Ver meu perfil", IconUser)}
          {link("/configuracoes", "Configurações", IconSettings)}
          {link("/guest", "Mesa rápida, sem campanha", IconBolt)}
          <button type="button" className={styles.appShellSheetItem} onClick={() => void signOut()}>
            <IconLogout aria-hidden="true" />
            Sair da conta
          </button>
        </div>
      </div>
    </Dialog>
  );
}
