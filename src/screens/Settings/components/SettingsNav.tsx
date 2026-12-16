import { IconChevronRight } from "@tabler/icons-react";
import { Link } from "react-router";
import { SETTINGS_SECTIONS, type SettingsSection } from "@/utils/settings/sections";

const SETTINGS_NAV = "grid gap-0.5 max-md:in-data-section:hidden";
const LINK = [
  "flex items-center gap-2.5 py-[9px] px-3 [font:600_var(--text-lg)/1.3_var(--font-sans)] text-muted rounded-sm",
  "[transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)]",
  "[&_svg]:size-[18px] [&_svg]:flex-none max-md:min-h-13 hover:not-aria-[current=page]:not-data-danger:text-text",
  "hover:not-aria-[current=page]:bg-hover data-danger:mt-4.5 data-danger:text-danger",
  "md:aria-[current=page]:not-data-danger:text-text md:aria-[current=page]:not-data-danger:bg-brand-soft",
  "md:aria-[current=page]:shadow-[inset_0_0_0_1px_var(--brand)]",
  "aria-[current=page]:data-danger:[background:color-mix(in_srgb,var(--danger)_14%,transparent)]",
].join(" ");
const CHEVRON = "ml-auto hidden max-md:block";

export function SettingsNav({ current }: { current: SettingsSection }) {
  return (
    <nav className={SETTINGS_NAV} aria-label="Seções">
      {SETTINGS_SECTIONS.map(({ key, label, icon: Icon }) => (
        <Link
          key={key}
          to={`/configuracoes/${key}`}
          aria-current={key === current ? "page" : undefined}
          data-danger={key === "excluir" || undefined}
          className={LINK}
        >
          <Icon aria-hidden="true" />
          {label}
          <IconChevronRight className={CHEVRON} aria-hidden="true" />
        </Link>
      ))}
    </nav>
  );
}
