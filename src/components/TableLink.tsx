import { IconPlayerPlayFilled, IconPlus } from "@tabler/icons-react";
import { Link } from "react-router";
import { buttonClass, type ButtonTone } from "@/components/Button";
import { ShellNoteLabel } from "@/screens/AppShell/components/ShellNoteLabel";
import { useLiveTable } from "@/utils/shell/liveTable";
import type { Campaign } from "@/types/campaigns";

export interface TableAction {
  to: string;
  label: string;
  live: boolean;
}

export function tableAction(campaign: Campaign, onAir: boolean): TableAction | null {
  const { id, tabletopId, role } = campaign;
  if (role !== "master") {
    return tabletopId
      ? { to: `/mesa/${tabletopId}/jogadores`, label: "Entrar na mesa", live: false }
      : null;
  }
  if (!tabletopId) return { to: `/campanhas/${id}`, label: "Criar a mesa", live: false };
  return {
    to: `/mesa/${tabletopId}`,
    label: onAir ? "Voltar à mesa no ar" : "Abrir a mesa",
    live: onAir,
  };
}

interface TableLinkProps {
  campaign: Campaign;
  tone?: ButtonTone;
  openLabel?: string;
  className?: string;
}

export function TableLink({
  campaign,
  tone = "secondary",
  openLabel,
  className = "",
}: TableLinkProps) {
  const liveTable = useLiveTable();
  const action = tableAction(campaign, liveTable !== null && liveTable === campaign.tabletopId);
  if (!action) return null;
  const opens = campaign.role === "master" && campaign.tabletopId !== null && !action.live;
  return (
    <Link
      to={action.to}
      className={
        action.live
          ? buttonClass("live", `text-on-brand bg-live ${className}`)
          : buttonClass(tone, className)
      }
    >
      {action.live ? (
        <span className="flex-none size-2 rounded-full bg-on-brand" aria-hidden="true" />
      ) : campaign.tabletopId ? (
        <IconPlayerPlayFilled aria-hidden="true" />
      ) : (
        <IconPlus aria-hidden="true" />
      )}
      <ShellNoteLabel>{opens && openLabel ? openLabel : action.label}</ShellNoteLabel>
    </Link>
  );
}
