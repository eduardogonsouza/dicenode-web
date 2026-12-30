import { IconChevronsDown, IconPlayerPlayFilled } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { Link, useLocation, type Location } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { Logo } from "@/components/Logo";
import { SiteFooter } from "@/components/SiteFooter";
import { Faq, SessionGuides } from "@/screens/Landing/components/PublicSections";
import { heading } from "@/publicContent/entry";
import { hasPendingInvite, readFromState, returnPathAfterSignIn } from "@/utils/auth/returnPath";
import { env } from "@/utils/env";
import { createDemoDocument, DEMO_MANSION_SCENE_ID } from "@/utils/tabletop/demo/demoTable";
import { findScene } from "@/utils/tabletop/model/document";
import { AccessPanel, type AccessForm } from "./components/AccessPanel";
import { EntryStage } from "./components/EntryStage";
import {
  ClosingSection,
  LiveSection,
  OrdemSection,
  PlacesSection,
} from "./components/LandingSections";

const SECTIONS = [
  { id: "mesa-ao-vivo", label: "Mesa" },
  { id: "ordem-paranormal", label: "Fichas" },
  { id: "guias", label: "Guias" },
  { id: "duvidas", label: "Dúvidas" },
];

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

function formOnArrival({ hash, state }: Location): AccessForm | null {
  const sentToSignIn = hash === "#entrar" || Boolean(readFromState(state)) || hasPendingInvite();
  return env.remoteEnabled && sentToSignIn ? "enter" : null;
}

export function LandingPage({ initialForm }: { initialForm?: AccessForm }) {
  const location = useLocation();
  const returnTo = returnPathAfterSignIn(readFromState(location.state));
  const [form, setForm] = useState(() => initialForm ?? formOnArrival(location));
  const { scene, initiative } = useDemoTable();

  useEffect(() => {
    if (form) import("@/app/signedInScreens").catch(() => undefined);
  }, [form]);

  useEffect(() => {
    document.getElementById(location.hash.slice(1))?.scrollIntoView({
      block: "nearest",
    });
  }, [location.hash]);

  return (
    <div className="bg-bg">
      <header className="absolute inset-[0_0_auto] z-2 flex items-center gap-2 py-4 px-7 max-md:py-2.5 max-md:px-3">
        <Link to="/" className="inline-flex no-underline" aria-label="DiceNode, página inicial">
          <Logo className="[--logo-size:var(--text-control)]" />
        </Link>
        <nav className="flex gap-1 ml-6 mr-auto max-lg:hidden" aria-label="Seções">
          {SECTIONS.map(({ id, label }) => (
            <a
              key={id}
              href={`#${id}`}
              className="inline-flex items-center min-h-9 px-2.5 [font:600_var(--text-sm)/1_var(--font-sans)] text-text no-underline rounded-sm hover:bg-hover"
            >
              {label}
            </a>
          ))}
        </nav>
        {env.remoteEnabled && (
          <div className="flex gap-2 ml-auto lg:ml-0">
            <Button tone="ghost" onClick={() => setForm("enter")}>
              Entrar
            </Button>
            <Button onClick={() => setForm("create")}>Criar conta</Button>
          </div>
        )}
      </header>
      <main>
        <section
          className="relative isolate flex items-end min-h-[max(100svh,640px)] overflow-hidden"
          aria-labelledby="titulo"
        >
          <EntryStage scene={scene} />
          <div
            className="absolute inset-0 [z-index:-1] pointer-events-none [background:linear-gradient(72deg,color-mix(in_srgb,var(--bg)_97%,transparent)_12%,color-mix(in_srgb,var(--bg)_70%,transparent)_34%,transparent_60%)] max-md:[background:linear-gradient(color-mix(in_srgb,var(--bg)_70%,transparent),transparent_18%,transparent_36%,color-mix(in_srgb,var(--bg)_94%,transparent)_60%)]"
            aria-hidden="true"
          />
          <div className="grid gap-4 max-w-[520px] pointer-events-none m-[0_0_48px_44px] [&_a]:pointer-events-auto [&_button]:pointer-events-auto max-md:gap-3 max-md:m-[0_16px_20px]">
            <h1
              id="titulo"
              className="m-0 [font-family:var(--font-sans)] font-extrabold text-[length:clamp(40px,4.4vw,60px)] max-md:text-[length:clamp(30px,8.8vw,34px)] leading-[1.05] tracking-[-0.02em] text-balance text-text"
            >
              {heading}
            </h1>
            <p className="m-0 max-w-[38ch] [font:400_var(--text-touch)/1.5_var(--font-sans)] max-md:text-[length:var(--text-control)] text-text">
              Mapa, névoa, fichas de Ordem Paranormal e uma tela só para os jogadores.
            </p>
            <div className="flex flex-wrap gap-2 [&>*]:min-h-11 [&>*]:px-5 [&>*]:text-[length:var(--text-lg)] max-md:[&>*]:w-full">
              <Link to="/guest" className={buttonClass("primary")}>
                <IconPlayerPlayFilled aria-hidden="true" />
                Abrir uma mesa agora
              </Link>
              {env.remoteEnabled && (
                <Button onClick={() => setForm("create")}>Criar conta grátis</Button>
              )}
            </div>
            <p className="m-0 [font:400_var(--text-sm)/1.5_var(--font-sans)] text-muted">
              Sem conta, a mesa fica salva neste navegador e funciona sem internet.
            </p>
          </div>
          <a
            href="#mesa-ao-vivo"
            className="absolute right-7 bottom-8 max-md:hidden inline-flex items-center gap-2 min-h-7 pointer-coarse:min-h-11 [font:600_var(--text-sm)/1_var(--font-sans)] text-text no-underline [&_svg]:size-5 hover:underline"
          >
            <IconChevronsDown aria-hidden="true" stroke={1.8} />
            Conheça a mesa
          </a>
        </section>
        <LiveSection scene={scene} />
        <PlacesSection scene={scene} />
        <OrdemSection scene={scene} initiative={initiative} />
        <SessionGuides />
        <Faq />
        <ClosingSection onEnter={env.remoteEnabled ? () => setForm("enter") : undefined} />
      </main>
      <SiteFooter />
      {form && (
        <AccessPanel
          form={form}
          returnTo={returnTo}
          onChange={setForm}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  );
}
