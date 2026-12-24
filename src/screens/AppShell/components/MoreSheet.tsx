import { IconBolt, IconLogout, IconSettings, IconUser } from "@tabler/icons-react";
import { Link } from "react-router";
import { signOut } from "@/api/auth";
import { Dialog } from "@/components/Dialog";
import { StorageMeter } from "@/components/StorageMeter";
import type { Campaign } from "@/types/campaigns";
import type { NavNote } from "@/utils/shell/campaignNav";
import { CampaignSwitcher } from "./CampaignSwitcher";
import type { ComponentProps, ElementType } from "react";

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
    <SheetItem
      as={Link}
      key={key ?? to}
      to={to}
      aria-current={key && current === key ? "page" : undefined}
      onClick={close}
    >
      <Glyph aria-hidden="true" />
      {label}
    </SheetItem>
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Menu">
      <div className="grid gap-3.5">
        {campaign && <CampaignSwitcher campaign={campaign} onClose={onCloseCampaign} />}
        <nav className="grid gap-0.5" aria-label="Mais páginas">
          {notes.map((note) => link(note.to, note.label, note.icon, note.key))}
          {recent.length > 0 && (
            <p className="m-0 py-0.5 px-2.5 [font:600_var(--text-xs)/1.4_var(--font-sans)] text-muted">
              Recentes
            </p>
          )}
          {recent.map((note) => link(note.to, note.label, note.icon))}
        </nav>
        <StorageMeter variant="panel" />
        <div className="grid gap-0.5">
          {link("/perfil", "Ver meu perfil", IconUser)}
          {link("/configuracoes", "Configurações", IconSettings)}
          {link("/guest", "Mesa rápida, sem campanha", IconBolt)}
          <SheetItem type="button" onClick={() => void signOut()}>
            <IconLogout aria-hidden="true" />
            Sair da conta
          </SheetItem>
        </div>
      </div>
    </Dialog>
  );
}

function SheetItem<T extends ElementType = "button">({
  as,
  ...props
}: { as?: T } & ComponentProps<T>) {
  const Tag: ElementType = as ?? "button";
  return (
    <Tag
      className="flex items-center gap-3 w-full min-h-11 px-3 [font:600_var(--text-lg)/1.2_var(--font-sans)] text-text text-left no-underline bg-transparent border-0 rounded-md cursor-pointer [&_svg]:flex-none [&_svg]:size-5 not-aria-[current=page]:[&_svg]:text-muted hover:not-aria-[current=page]:bg-hover aria-[current=page]:bg-brand-soft aria-[current=page]:shadow-[inset_0_0_0_1px_var(--brand)] aria-[current=page]:[&_svg]:text-brand-ink focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2"
      {...props}
    />
  );
}
