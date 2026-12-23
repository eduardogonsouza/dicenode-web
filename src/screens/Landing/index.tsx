import { Faq, SessionGuides } from "@/screens/Landing/components/PublicSections";
import { heading, description } from "@/publicContent/entry";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { IconChevronsDown } from "@tabler/icons-react";
import { env } from "@/utils/env";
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
const LANDING_PAGE_PAGE = "[--shade:var(--bg)] bg-bg";
const LANDING_PAGE_TOPBAR =
  "absolute inset-[0_0_auto] z-2 flex items-center gap-11 h-18 py-0 px-8 [background:linear-gradient(to_bottom,color-mix(in_srgb,var(--shade)_85%,transparent),transparent)] max-lg:gap-4 max-lg:px-4";
const LANDING_PAGE_HOME = "inline-flex no-underline";
const LANDING_PAGE_NAV = [
  "flex gap-7 [&_a]:py-1.5 [&_a]:px-0 [&_a]:[font:600_var(--text-xs)/1_var(--font-sans)]",
  "[&_a]:[text-decoration:underline_2px_transparent] [&_a]:[text-underline-offset:6px] [&_a]:text-text",
  "[&_a]:[transition:color_var(--duration-state)_var(--ease-out),text-decoration-color_var(--duration-state)_var(--ease-out)]",
  "[@media(hover:hover)]:[&_a:hover]:text-text [@media(hover:hover)]:[&_a:hover]:[text-decoration-color:var(--line-strong)]",
  "max-lg:hidden",
].join(" ");
const LANDING_PAGE_DEMO =
  "ml-auto [font:400_var(--text-xs)/1.2_var(--font-sans)] whitespace-nowrap text-muted max-sm:hidden";
const LANDING_PAGE_SIGN_IN = "hidden no-underline max-lg:inline-flex max-sm:ml-auto";
const LANDING_PAGE_HERO = [
  "relative isolate grid [grid-template-columns:minmax(0,1fr)_380px] items-end gap-12 min-h-svh p-[84px_32px_32px]",
  "overflow-hidden [@media(max-height:940px)_and_(min-width:1101px)]:pt-[76px]",
  "[@media(max-height:940px)_and_(min-width:1101px)]:pb-5 max-lg:grid-cols-1 max-lg:gap-7 max-lg:min-h-auto",
  "max-lg:p-[0_16px_24px]",
].join(" ");
const LANDING_PAGE_HERO_SHADE = [
  "absolute inset-0 [z-index:-1]",
  "[background:linear-gradient(0deg,var(--bg)_0%,transparent_40%),linear-gradient(90deg,color-mix(in_srgb,var(--shade)_72%,transparent)_0%,color-mix(in_srgb,var(--shade)_44%,transparent)_36%,transparent_56%)]",
  "max-lg:bottom-auto max-lg:h-[60svh]",
  "max-lg:bg-[linear-gradient(0deg,var(--bg)_0%,color-mix(in_srgb,var(--shade)_80%,transparent)_42%,color-mix(in_srgb,var(--shade)_12%,transparent)_72%,color-mix(in_srgb,var(--shade)_40%,transparent)_100%)]",
].join(" ");
const LANDING_PAGE_HERO_COPY =
  "grid gap-4.5 max-w-[640px] pb-3 max-lg:content-end max-lg:min-h-[60svh] max-lg:pt-20 max-lg:pb-2 max-lg:px-0";
const LANDING_PAGE_HEADLINE =
  "m-0 [font:800_var(--text-hero)/1.04_var(--font-sans)] [letter-spacing:-0.02em] text-balance text-text";
const LANDING_PAGE_LEDE =
  "m-0 max-w-[52ch] [font:400_var(--text-display-sm)/1.6_var(--font-sans)] text-text max-lg:text-[length:var(--text-lg)]";
const LANDING_PAGE_QUICK_START =
  "grid grid-cols-[3fr_2fr] gap-2 max-w-[460px] lg:hidden [&>*]:min-h-11 [&>*]:justify-center [&>*:only-child]:col-span-full";
const LANDING_PAGE_SCROLL_CUE =
  "justify-self-start inline-flex items-center gap-2 mt-2.5 [font:600_var(--text-xs)/1_var(--font-sans)] no-underline text-text [&_svg]:w-5 [&_svg]:h-5 hover:underline";

const SITE_LOGO = "[--logo-size:var(--text-touch)]";
function useDemoTable() {
  const [table] = useState(() => {
    const document = createDemoDocument();
    const scene = findScene(document, DEMO_MANSION_SCENE_ID);
    if (!scene) {
      throw new Error("cena da mansão ausente nos dados de exemplo");
    }
    return {
      scene,
      initiative: document.initiative,
    };
  });
  return table;
}
export function LandingPage() {
  const location = useLocation();
  const returnTo = returnPathAfterSignIn(readFromState(location.state));
  const { scene, initiative } = useDemoTable();
  useEffect(() => {
    document.getElementById(location.hash.slice(1))?.scrollIntoView({
      block: "nearest",
    });
  }, [location.hash]);
  return (
    <div className={LANDING_PAGE_PAGE} data-entry={true}>
      <header className={LANDING_PAGE_TOPBAR}>
        <Link to="/" className={LANDING_PAGE_HOME} aria-label="DiceNode, página inicial">
          <Logo className={SITE_LOGO} />
        </Link>
        <nav className={LANDING_PAGE_NAV} aria-label="Seções">
          {[
            {
              id: "mesa-ao-vivo",
              label: "Mesa",
            },
            {
              id: "ordem-paranormal",
              label: "Fichas",
            },
            {
              id: "guias",
              label: "Guias",
            },
            {
              id: "duvidas",
              label: "Dúvidas",
            },
          ].map(({ id, label }) => (
            <a key={id} href={`#${id}`}>
              {label}
            </a>
          ))}
        </nav>
        <span className={LANDING_PAGE_DEMO}>mesa de exemplo ao fundo</span>
        <a href="#entrar" className={buttonClass("secondary", LANDING_PAGE_SIGN_IN)}>
          Entrar
        </a>
      </header>
      <main>
        <section className={LANDING_PAGE_HERO} aria-labelledby="titulo">
          <HeroBoard scene={scene} />
          <div className={LANDING_PAGE_HERO_SHADE} aria-hidden="true" />
          <div className={LANDING_PAGE_HERO_COPY}>
            <h1 id="titulo" className={LANDING_PAGE_HEADLINE}>
              {heading}
            </h1>
            <p className={LANDING_PAGE_LEDE}>{description}</p>
            <div className={LANDING_PAGE_QUICK_START}>
              <Link to="/guest" className={buttonClass("primary")}>
                Abrir mesa sem conta
              </Link>
              {env.remoteEnabled && (
                <a href="#entrar" className={buttonClass("secondary")}>
                  Entrar
                </a>
              )}
            </div>
            <a href="#mesa-ao-vivo" className={LANDING_PAGE_SCROLL_CUE}>
              <IconChevronsDown aria-hidden="true" stroke={1.8} />
              Conheça a mesa
            </a>
          </div>
          <EntryPanel returnTo={returnTo} />
        </section>
        <LiveSection scene={scene} />
        <PlacesSection scene={scene} />
        <OrdemSection scene={scene} initiative={initiative} />
        {
          <>
            <SessionGuides />
            <Faq />
          </>
        }
        <ClosingSection />
      </main>
      <SiteFooter />
    </div>
  );
}
