import type { ReactNode } from "react";
import { Link } from "react-router";
import { buttonClass } from "@/components/Button";
import { DEMO_SELECTED_TOKEN_ID } from "@/utils/tabletop/demo/demoTable";
import { MansionPlan } from "./MansionPlan";
import { InitiativeList } from "./InitiativeList";
import { TokenSheet } from "./TokenSheet";
import { SceneCanvas } from "@/components/SceneCanvas";
import type { Audience } from "@/types/editor";
import type { InitiativeState, TabletopScene } from "@/types/tabletop";

const LANDING_SECTIONS_SECTION =
  "grid [grid-template-columns:minmax(0,5fr)_minmax(0,7fr)] items-center gap-16 max-w-[1200px] my-0 mx-auto py-22 px-8 max-[961px]:grid-cols-1 max-[961px]:gap-9 max-[961px]:py-[72px] max-[961px]:px-4";

const LANDING_SECTIONS_COPY =
  "min-[961px]:in-data-flipped:[order:2] max-[961px]:in-data-flipped:order-none";

const LANDING_SECTIONS_TITLE =
  "m-[0_0_22px] [font:800_var(--text-landing-heading)/1.1_var(--font-sans)] [letter-spacing:-0.015em] text-balance text-text";

const LANDING_SECTIONS_FOLDER = "m-0";

const LANDING_SECTIONS_TAB =
  "inline-block p-[7px_14px_6px] [font:600_var(--text-xs)/1.2_var(--font-sans)] text-text bg-surface border border-solid border-line [border-bottom:none] [border-radius:var(--radius-md)_var(--radius-md)_0_0]";

const LANDING_SECTIONS_FOLDER_BODY =
  "p-2 bg-surface border border-solid border-line [border-radius:0_var(--radius-md)_var(--radius-md)_var(--radius-md)] [box-shadow:var(--shadow-lg)]";

const LANDING_SECTIONS_CLOSE_UP = "block w-full h-auto [aspect-ratio:3/2] bg-bg";

const LANDING_SECTIONS_PAIR = "grid grid-cols-2 gap-5 max-[601px]:grid-cols-1";

const LANDING_SECTIONS_TEXT =
  "m-[0_0_14px] max-w-[52ch] [font:400_var(--text-control)/1.65_var(--font-sans)] text-text";

const LANDING_SECTIONS_SCREEN = "m-0";

const LANDING_SECTIONS_SCREEN_GLASS =
  "relative p-3.5 bg-raised border border-solid border-line rounded-md [box-shadow:var(--shadow-lg)]";

const LANDING_SECTIONS_CANVAS = "block w-full h-auto [aspect-ratio:1600/1000] bg-bg";

const LANDING_SECTIONS_ON_AIR = [
  "absolute top-7 left-7 flex items-center gap-2 py-1 px-[9px] [font:600_var(--text-xs)/1.2_var(--font-sans)]",
  "[color:var(--live-soft)] [background:color-mix(in_srgb,var(--live)_88%,transparent)] before:[content:''] before:w-[7px]",
  "before:h-[7px] before:rounded-full before:[background:var(--on-live)]",
].join(" ");

const LANDING_SECTIONS_SCREEN_CAPTION =
  "mt-3.5 text-center [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted";

const LANDING_SECTIONS_PLACES = [
  "grid gap-6 m-0 [&_div]:grid [&_div]:gap-1.5 [&_dt]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_dt]:text-text [&_dd]:m-0",
  "[&_dd]:max-w-[52ch] [&_dd]:text-pretty [&_dd]:[font:400_var(--text-control)/1.65_var(--font-sans)] [&_dd]:text-text",
].join(" ");

const LANDING_SECTIONS_CARDS = "grid grid-cols-2 items-start gap-5 max-[601px]:grid-cols-1";

const LANDING_SECTIONS_CLOSING = [
  "grid [justify-items:center] gap-[13px] max-w-[720px] m-[24px_auto_112px] py-13 px-8 text-center text-text bg-surface border",
  "border-solid border-line rounded-lg [box-shadow:var(--shadow-md)] max-[961px]:mx-4 max-[961px]:mt-2 max-[961px]:mb-[72px]",
].join(" ");

const LANDING_SECTIONS_CLOSING_TITLE =
  "m-0 [font:800_var(--text-nav-title)/52px_var(--font-sans)] [letter-spacing:-0.01em]";

const LANDING_SECTIONS_CLOSING_TEXT = "m-0 [font:400_var(--text-lg)/26px_var(--font-sans)]";

const LANDING_SECTIONS_CLOSING_ACTIONS =
  "grid [grid-template-columns:repeat(2,minmax(0,220px))] justify-center gap-3 w-full mt-1.5 max-[601px]:grid-cols-1";

const DEMO_CONTENT = "contents";

interface SectionProps {
  id: string;
  title: string;
  visual: ReactNode;
  flipped?: boolean;
  children: ReactNode;
}

function Section({ id, title, visual, flipped = false, children }: SectionProps) {
  return (
    <section
      id={id}
      className={LANDING_SECTIONS_SECTION}
      data-flipped={flipped || undefined}
      aria-labelledby={`${id}-titulo`}
    >
      <div className={LANDING_SECTIONS_COPY}>
        <h2 id={`${id}-titulo`} className={LANDING_SECTIONS_TITLE}>
          {title}
        </h2>
        {children}
      </div>
      <div>{visual}</div>
    </section>
  );
}

interface FolderViewProps {
  scene: TabletopScene;
  audience: Audience;
  tab: string;
}

const FOG_EDGE_FRAMING = "680 330 660 440";

function FolderView({ scene, audience, tab }: FolderViewProps) {
  return (
    <figure className={LANDING_SECTIONS_FOLDER}>
      <figcaption className={LANDING_SECTIONS_TAB}>{tab}</figcaption>
      <div className={LANDING_SECTIONS_FOLDER_BODY}>
        <SceneCanvas
          className={LANDING_SECTIONS_CLOSE_UP}
          scene={scene}
          audience={audience}
          label={tab}
          plan={<MansionPlan />}
          framing={FOG_EDGE_FRAMING}
        />
      </div>
    </figure>
  );
}

export function LiveSection({ scene }: { scene: TabletopScene }) {
  return (
    <Section
      id="mesa-ao-vivo"
      title="Você vê tudo. Eles veem o que você liberou."
      visual={
        <div className={LANDING_SECTIONS_PAIR}>
          <FolderView scene={scene} audience="master" tab="Você vê" />
          <FolderView scene={scene} audience="players" tab="Os jogadores veem" />
        </div>
      }
    >
      <p className={LANDING_SECTIONS_TEXT}>
        A névoa, os tokens escondidos e as suas marcas ficam do seu lado da mesa. Os jogadores
        recebem só a cena que está no ar, no momento em que você decidir.
      </p>
      <p className={LANDING_SECTIONS_TEXT}>
        Trocar de cena não arrasta os jogadores junto: eles só mudam quando você põe a nova cena no
        ar.
      </p>
    </Section>
  );
}

export function PlacesSection({ scene }: { scene: TabletopScene }) {
  return (
    <Section
      id="presencial-e-online"
      title="Na mesma sala ou cada um em casa."
      flipped
      visual={
        <figure className={LANDING_SECTIONS_SCREEN}>
          <div className={LANDING_SECTIONS_SCREEN_GLASS}>
            <SceneCanvas
              className={LANDING_SECTIONS_CANVAS}
              scene={scene}
              audience="players"
              label="Tela dos jogadores"
              plan={<MansionPlan />}
            />
            <span className={LANDING_SECTIONS_ON_AIR}>No ar</span>
          </div>
          <figcaption className={LANDING_SECTIONS_SCREEN_CAPTION}>Tela dos jogadores</figcaption>
        </figure>
      }
    >
      <dl className={LANDING_SECTIONS_PLACES}>
        <div>
          <dt>Presencial</dt>
          <dd>
            A tela dos jogadores vai para a TV ou para uma segunda janela, e você conduz do
            notebook.
          </dd>
        </div>
        <div>
          <dt>Online</dt>
          <dd>Cada jogador abre a mesa no próprio navegador. A voz fica na chamada de vocês.</dd>
        </div>
      </dl>
    </Section>
  );
}

interface OrdemSectionProps {
  scene: TabletopScene;
  initiative: InitiativeState;
}

export function OrdemSection({ scene, initiative }: OrdemSectionProps) {
  const index = scene.tokens.findIndex(({ id }) => id === DEMO_SELECTED_TOKEN_ID);
  return (
    <Section
      id="ordem-paranormal"
      title="Feita primeiro para Ordem Paranormal."
      visual={
        <div
          className={LANDING_SECTIONS_CARDS}
          role="img"
          aria-label="Exemplo da ficha de um token e da ordem de ação na mesa"
        >
          <div className={DEMO_CONTENT} aria-hidden="true">
            <TokenSheet
              token={scene.tokens[index]}
              sceneHasTokens
              number={index + 1}
              cellSize={scene.grid.size}
            />
            <InitiativeList initiative={initiative} />
          </div>
        </div>
      }
    >
      <p className={LANDING_SECTIONS_TEXT}>
        Cada token carrega PV, PE e Sanidade, ou PD no Sobrevivendo ao Horror. A ordem de ação fica
        ao lado do mapa, com a rodada e quem está fora de combate.
      </p>
      <p className={LANDING_SECTIONS_TEXT}>
        A mesa já serve para qualquer outro sistema, e vêm aí fichas prontas de outros jogos e a
        criação do seu próprio sistema.
      </p>
    </Section>
  );
}

export function ClosingSection() {
  return (
    <section className={LANDING_SECTIONS_CLOSING} aria-labelledby="comece-titulo">
      <h2 id="comece-titulo" className={LANDING_SECTIONS_CLOSING_TITLE}>
        A próxima sessão começa aqui.
      </h2>
      <p className={LANDING_SECTIONS_CLOSING_TEXT}>
        Abra a mesa rápida agora, sem conta, ou entre na sua conta.
      </p>
      <div className={LANDING_SECTIONS_CLOSING_ACTIONS}>
        <Link to="/guest" className={buttonClass("primary")}>
          Abrir mesa rápida
        </Link>
        <a href="#entrar" className={buttonClass("secondary")}>
          Entrar na conta
        </a>
      </div>
    </section>
  );
}
