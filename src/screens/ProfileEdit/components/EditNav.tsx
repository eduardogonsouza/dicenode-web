import { Link } from "react-router";

const PROFILE_EDIT_NAV = [
  "grid gap-0.5 [&_a]:py-[9px] [&_a]:px-3 [&_a]:[font:600_var(--text-lg)/1.3_var(--font-sans)] [&_a]:text-muted [&_a]:rounded-sm",
  "[&_a]:[transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)]",
  "[&_a:hover:not([aria-current])]:text-text [&_a:hover:not([aria-current])]:bg-hover [&_a[aria-current]]:text-text",
  "[&_a[aria-current]]:bg-brand-soft [&_a[aria-current]]:[box-shadow:inset_0_0_0_1px_var(--brand)] max-md:flex",
  "max-md:overflow-x-auto max-md:[&_a]:whitespace-nowrap",
].join(" ");

export const EDIT_SECTIONS = [
  { key: "identidade", label: "Foto e nome" },
  { key: "sobre", label: "Sobre mim" },
  { key: "jogo", label: "Como eu jogo" },
  { key: "limites", label: "Antes de jogar comigo" },
  { key: "vitrine", label: "Vitrine de agentes" },
] as const;

type EditSectionKey = (typeof EDIT_SECTIONS)[number]["key"];

export function EditNav({ current }: { current: EditSectionKey }) {
  return (
    <nav className={PROFILE_EDIT_NAV} aria-label="Seções do perfil">
      {EDIT_SECTIONS.map(({ key, label }) => (
        <Link key={key} to={`#${key}`} replace aria-current={key === current ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
