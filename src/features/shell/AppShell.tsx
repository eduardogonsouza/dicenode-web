import { Link, NavLink, Outlet, useMatches } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { Logo } from "@/components/Logo";
import { signOut } from "@/features/auth/api";
import { useSession } from "@/lib/session/store";
import styles from "./AppShell.module.css";

const NAV = [
  { to: "/campanhas", label: "Campanhas" },
  { to: "/arquivo", label: "Arquivo" },
  { to: "/fichas", label: "Fichas" },
  { to: "/catalogo", label: "Catálogo" },
  { to: "/lixeira", label: "Lixeira" },
  { to: "/configuracoes", label: "Configurações" },
];

function isWide(handle: unknown) {
  return typeof handle === "object" && handle !== null && "wide" in handle && handle.wide === true;
}

export function AppShell() {
  const session = useSession();
  const name = session?.profile.displayName ?? session?.profile.email;
  const wide = useMatches().some((match) => isWide(match.handle));

  return (
    <div className={styles.shell}>
      <a href="#conteudo" className={styles.skip}>
        Pular para o conteúdo
      </a>
      <header className={styles.bar}>
        <Link to="/campanhas" className={styles.home} aria-label="DiceNode, suas campanhas">
          <Logo />
        </Link>
        <nav className={styles.nav} aria-label="Principal">
          {NAV.map(({ to, label }) => (
            <NavLink key={to} to={to} className={styles.navLink}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className={styles.account}>
          <Link to="/guest" className={buttonClass("plain", styles.quickTable)}>
            Mesa rápida
          </Link>
          <span className={styles.name}>{name}</span>
          <Button onClick={() => void signOut()}>Sair</Button>
        </div>
      </header>
      <main id="conteudo" tabIndex={-1} className={styles.main} data-wide={wide || undefined}>
        <Outlet />
      </main>
    </div>
  );
}
