import { Link } from "react-router";
import { SETTINGS_SECTIONS, type SettingsSection } from "@/utils/settings/sections";

export function SettingsNav({ current }: { current: SettingsSection }) {
  return (
    <nav className="grid max-md:grid-cols-2 gap-1 md:gap-0.5" aria-label="Seções">
      {SETTINGS_SECTIONS.map(({ key, label, icon: Icon }) => (
        <Link
          key={key}
          to={`/configuracoes/${key}`}
          replace
          preventScrollReset
          aria-current={key === current ? "page" : undefined}
          className="flex items-center gap-2.5 min-h-11 py-2.5 px-3 [font:600_var(--text-md)/1.45_var(--font-sans)] text-muted no-underline border border-line md:border-transparent bg-surface md:bg-transparent rounded-md transition-colors duration-(--duration-state) ease-(--ease-out) [&_svg]:size-[1.3em] [&_svg]:flex-none hover:not-aria-[current=page]:text-text hover:not-aria-[current=page]:bg-hover aria-[current=page]:text-text aria-[current=page]:bg-brand-soft aria-[current=page]:shadow-[inset_0_0_0_1px_var(--brand)] aria-[current=page]:[&_svg]:text-brand-ink"
        >
          <Icon aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
