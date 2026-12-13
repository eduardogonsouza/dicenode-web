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
import styles from "@/styles/landing.module.scss";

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
      className={`${styles.landingSectionsSection} max-[961px]:grid-cols-1 max-[961px]:gap-9 max-[961px]:py-[72px] max-[961px]:px-4`}
      data-flipped={flipped || undefined}
      aria-labelledby={`${id}-titulo`}
    >
      <div className={`${styles.landingSectionsCopy} max-[961px]:in-data-flipped:order-none`}>
        <h2 id={`${id}-titulo`} className={styles.landingSectionsTitle}>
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
    <figure className={styles.landingSectionsFolder}>
      <figcaption className={styles.landingSectionsTab}>{tab}</figcaption>
      <div className={styles.landingSectionsFolderBody}>
        <SceneCanvas
          className={styles.landingSectionsCloseUp}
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
        <div className={`${styles.landingSectionsPair} max-[601px]:grid-cols-1`}>
          <FolderView scene={scene} audience="master" tab="Você vê" />
          <FolderView scene={scene} audience="players" tab="Os jogadores veem" />
        </div>
      }
    >
      <p className={styles.landingSectionsText}>
        A névoa, os tokens escondidos e as suas marcas ficam do seu lado da mesa. Os jogadores
        recebem só a cena que está no ar, no momento em que você decidir.
      </p>
      <p className={styles.landingSectionsText}>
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
        <figure className={styles.landingSectionsScreen}>
          <div className={styles.landingSectionsScreenGlass}>
            <SceneCanvas
              className={styles.landingSectionsCanvas}
              scene={scene}
              audience="players"
              label="Tela dos jogadores"
              plan={<MansionPlan />}
            />
            <span className={styles.landingSectionsOnAir}>No ar</span>
          </div>
          <figcaption className={styles.landingSectionsScreenCaption}>
            Tela dos jogadores
          </figcaption>
        </figure>
      }
    >
      <dl className={styles.landingSectionsPlaces}>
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
          className={`${styles.landingSectionsCards} max-[601px]:grid-cols-1`}
          role="img"
          aria-label="Exemplo da ficha de um token e da ordem de ação na mesa"
        >
          <div className="contents" aria-hidden="true">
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
      <p className={styles.landingSectionsText}>
        Cada token carrega PV, PE e Sanidade, ou PD no Sobrevivendo ao Horror. A ordem de ação fica
        ao lado do mapa, com a rodada e quem está fora de combate.
      </p>
      <p className={styles.landingSectionsText}>
        A mesa já serve para qualquer outro sistema, e vêm aí fichas prontas de outros jogos e a
        criação do seu próprio sistema.
      </p>
    </Section>
  );
}

export function ClosingSection() {
  return (
    <section
      className={`${styles.landingSectionsClosing} max-[961px]:mx-4 max-[961px]:mt-2 max-[961px]:mb-[72px]`}
      aria-labelledby="comece-titulo"
    >
      <h2 id="comece-titulo" className={styles.landingSectionsClosingTitle}>
        A próxima sessão começa aqui.
      </h2>
      <p className={styles.landingSectionsClosingText}>
        Abra a mesa rápida agora, sem conta, ou entre na sua conta.
      </p>
      <div className={`${styles.landingSectionsClosingActions} max-[601px]:grid-cols-1`}>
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
