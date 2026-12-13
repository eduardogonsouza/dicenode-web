import { Link } from "react-router";
import styles from "@/styles/profile.module.scss";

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
    <nav
      className={`${styles.profileEditNav} max-md:flex max-md:overflow-x-auto max-md:[&_a]:whitespace-nowrap`}
      aria-label="Seções do perfil"
    >
      {EDIT_SECTIONS.map(({ key, label }) => (
        <Link key={key} to={`#${key}`} replace aria-current={key === current ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
