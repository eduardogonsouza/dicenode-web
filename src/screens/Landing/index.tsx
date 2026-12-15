import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { IconChevronsDown } from "@tabler/icons-react";
import { buttonClass } from "@/components/Button";
import { Logo } from "@/components/Logo";
import { readFromState, returnPathAfterSignIn } from "@/utils/auth/returnPath";
import { SiteFooter } from "@/components/SiteFooter";
import { createDemoDocument, DEMO_MANSION_SCENE_ID } from "@/utils/tabletop/demo/demoTable";
import { findScene } from "@/utils/tabletop/model/document";
import { EntryPanel } from "./components/EntryPanel";
import { HeroBoard } from "./components/HeroBoard";
import {
  ClosingSection,
  LiveSection,
  OrdemSection,
  PlacesSection,
} from "./components/LandingSections";
import styles from "@/styles/landing.module.scss";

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

  useEffect(() => {
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "nearest" });
  }, [location.hash]);

  return (
    <div className={styles.landingPagePage}>
      <header className={`${styles.landingPageTopbar} max-lg:gap-4 max-lg:px-4`}>
        <Link to="/" className={styles.landingPageHome} aria-label="DiceNode, página inicial">
          <Logo className={styles.landingPageLogo} />
        </Link>
        <nav className={`${styles.landingPageNav} max-lg:hidden`} aria-label="Seções">
          {SECTIONS.map(({ id, label }) => (
            <a key={id} href={`#${id}`}>
              {label}
            </a>
          ))}
        </nav>
        <span className={`${styles.landingPageDemo} max-sm:hidden`}>mesa de exemplo ao fundo</span>
        <a
          href="#entrar"
          className={`${buttonClass("secondary", styles.landingPageSignIn)} max-lg:inline-flex max-sm:ml-auto`}
        >
          Entrar
        </a>
      </header>
      <main>
        <section
          className={`${styles.landingPageHero} [@media(max-height:940px)_and_(min-width:1101px)]:pt-[76px] [@media(max-height:940px)_and_(min-width:1101px)]:pb-5 max-lg:grid-cols-1 max-lg:gap-7 max-lg:min-h-auto max-lg:p-[0_16px_24px]`}
          aria-labelledby="titulo"
        >
          <HeroBoard scene={scene} />
          <div
            className={`${styles.landingPageHeroShade} max-lg:bottom-auto max-lg:h-[60svh] max-lg:bg-[linear-gradient(0deg,var(--bg)_0%,color-mix(in_srgb,var(--shade)_90%,transparent)_42%,color-mix(in_srgb,var(--shade)_35%,transparent)_72%,color-mix(in_srgb,var(--shade)_70%,transparent)_100%)]`}
            aria-hidden="true"
          />
          <div
            className={`${styles.landingPageHeroCopy} max-lg:content-end max-lg:min-h-[60svh] max-lg:pt-20 max-lg:pb-2 max-lg:px-0`}
          >
            <h1 id="titulo" className={styles.landingPageHeadline}>
              A mesa que você conduz. A cena que eles veem.
            </h1>
            <p className={`${styles.landingPageLede} max-lg:text-[15px]`}>
              Uma mesa virtual para RPG presencial ou online: você monta o mapa, a névoa e os
              tokens, e decide o que vai para a tela dos jogadores.
            </p>
            <a href="#mesa-ao-vivo" className={styles.landingPageScrollCue}>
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
      <SiteFooter />
    </div>
  );
}
