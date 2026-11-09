import { Link, NavLink, Outlet } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { Logo } from "@/components/Logo";
import { signOut } from "@/features/auth/api";
import { useSession } from "@/lib/session/store";
import styles from "./AppShell.module.css";

const NAV = [
  { to: "/campanhas", label: "Campanhas" },
  { to: "/lixeira", label: "Lixeira" },
  { to: "/configuracoes", label: "Configurações" },
];

export function AppShell() {
  const session = useSession();
  const name = session?.profile.displayName ?? session?.profile.email;

  return (
    <div className={styles.shell}>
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
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
