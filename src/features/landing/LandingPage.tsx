import { useState } from "react";
import { Link, useLocation } from "react-router";
import { IconChevronsDown } from "@tabler/icons-react";
import { buttonClass } from "@/components/Button";
import { Logo } from "@/components/Logo";
import { readFromState, returnPathAfterSignIn } from "@/features/auth/returnPath";
import { createDemoDocument, DEMO_MANSION_SCENE_ID } from "@/features/tabletop/demo/demoTable";
import { findScene } from "@/features/tabletop/model/document";
import { EntryPanel } from "./EntryPanel";
import { HeroBoard } from "./HeroBoard";
import { ClosingSection, LiveSection, OrdemSection, PlacesSection } from "./LandingSections";
import styles from "./LandingPage.module.css";

const SECTIONS = [
  { id: "mesa-ao-vivo", label: "A mesa ao vivo" },
  { id: "presencial-e-online", label: "Presencial e online" },
  { id: "ordem-paranormal", label: "Ordem Paranormal" },
];

function useDemoTable() {
  const [table] = useState(() => {
    const document = createDemoDocument();
    const scene = findScene(document, DEMO_MANSION_SCENE_ID);
    if (!scene) {
      throw new Error("cena da mansão ausente nos dados de exemplo");
    }
    return { scene, initiative: document.initiative };
  });
  return table;
}

export function LandingPage() {
  const location = useLocation();
  const returnTo = returnPathAfterSignIn(readFromState(location.state));
  const { scene, initiative } = useDemoTable();

  return (
    <div className={styles.page}>
      <header className={styles.topbar}>
        <Link to="/" className={styles.home} aria-label="DiceNode, página inicial">
          <Logo className={styles.logo} />
        </Link>
        <nav className={styles.nav} aria-label="Seções">
          {SECTIONS.map(({ id, label }) => (
            <a key={id} href={`#${id}`}>
              {label}
            </a>
          ))}
        </nav>
        <span className={styles.demo}>mesa de exemplo ao fundo</span>
        <a href="#entrar" className={buttonClass("plain", styles.signIn)}>
          Entrar
        </a>
      </header>
      <main>
        <section className={styles.hero} aria-labelledby="titulo">
          <HeroBoard scene={scene} />
          <div className={styles.heroShade} aria-hidden="true" />
          <div className={styles.heroCopy}>
            <h1 id="titulo" className={styles.headline}>
              A mesa que você conduz. A cena que eles veem.
            </h1>
            <p className={styles.lede}>
              Uma mesa virtual para RPG presencial ou online: você monta o mapa, a névoa e os
              tokens, e decide o que vai para a tela dos jogadores.
            </p>
            <a href="#mesa-ao-vivo" className={styles.scrollCue}>
              <IconChevronsDown aria-hidden="true" stroke={1.8} />
              Conheça a mesa
            </a>
          </div>
          <EntryPanel returnTo={returnTo} />
        </section>
        <LiveSection scene={scene} />
        <PlacesSection scene={scene} />
        <OrdemSection scene={scene} initiative={initiative} />
        <ClosingSection />
      </main>
      <footer className={styles.footer}>
        <Logo />
        <p>
          Ordem Paranormal é uma marca de Cellbit e da Jambô Editora. O DiceNode é independente e
          não tem relação com elas.
        </p>
      </footer>
    </div>
  );
}
