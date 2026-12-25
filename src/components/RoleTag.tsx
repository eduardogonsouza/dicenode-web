import { IconCrown, IconUser } from "@tabler/icons-react";
import { ROLE_LINE } from "@/utils/campaigns/campaignBrowse";
import type { Campaign } from "@/types/campaigns";

interface RoleTagProps {
  role: Campaign["role"];
  label?: string;
  className?: string;
}

export function RoleTag({ role, label = ROLE_LINE[role], className = "" }: RoleTagProps) {
  const RoleIcon = role === "master" ? IconCrown : IconUser;
  return (
    <span
      className={`inline-flex items-center gap-1.5 min-h-6 px-2 [font:600_var(--text-xs)/1.35_var(--font-sans)] whitespace-nowrap text-text bg-raised border border-line-strong rounded-sm [&_svg]:size-4 ${className}`}
    >
      <RoleIcon aria-hidden="true" />
      {label}
    </span>
  );
}
