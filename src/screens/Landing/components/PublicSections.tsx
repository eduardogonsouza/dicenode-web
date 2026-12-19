import type { TabletopScene } from "@/types/tabletop";
import type { Audience } from "@/types/editor";
import { useState, useRef, useEffect } from "react";
import { IconChevronRight } from "@tabler/icons-react";
import { Link as RouterLink } from "react-router";
import { questions, guides, notice } from "@/publicContent/entry";
import { articles, systems, pathFor } from "@/publicContent/guides";
import { OptionTabs } from "@/components/OptionTabs";
export function Faq() {
  return (
    <section className="ux ux-faq" id="duvidas">
      <h2>Dúvidas sobre a mesa virtual</h2>
      {questions.map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
      <small>{notice}</small>
    </section>
  );
}

export function SessionGuides() {
  return (
    <section className="ux ux-guide" id="guias">
      <h2>Prepare sua primeira sessão</h2>
      {guides.map(([id, name, text]) => (
        <details key={id}>
          <summary>{name}</summary>
          <p>{text}</p>
          <a href={"#" + id}>Ver na mesa de exemplo</a>
        </details>
      ))}
      <nav className="reading-links" aria-label="Guias passo a passo">
        <h3>Guias passo a passo</h3>
        {articles.map((article) => (
          <a key={article.slug} href={pathFor(article)}>
            {article.title}
            <IconChevronRight size={18} />
          </a>
        ))}
      </nav>
      <nav className="reading-links" aria-label="Sistemas">
        <h3>Sistemas disponíveis</h3>
        {systems.map((item) => (
          <a key={item.slug} href={pathFor(item)}>
            {item.title} · {item.edition}
            <IconChevronRight size={18} />
          </a>
        ))}
      </nav>
    </section>
  );
}

export function AccessOptions({ form, invite }: { form: React.ReactNode; invite: boolean }) {
  const [login, set] = useState(Boolean(invite));
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function enter() {
      set(true);
      requestAnimationFrame(() => {
        panel.current?.scrollIntoView({ block: "start" });
        panel.current?.querySelector("input")?.focus({ preventScroll: true });
      });
    }
    const links = document.querySelectorAll('a[href="#entrar"]');
    links.forEach((link) => link.addEventListener("click", enter));
    if (invite || location.hash === "#entrar") enter();
    return () => links.forEach((link) => link.removeEventListener("click", enter));
  }, [invite]);
  return (
    <div ref={panel} className="ux-pad access">
      {invite && <p>Entre ou crie uma conta para aceitar o convite da campanha.</p>}
      {login ? (
        <>
          <button className="compare-action" onClick={() => set(false)}>
            Voltar às opções
          </button>
          {form}
        </>
      ) : (
        <div className="ux">
          <RouterLink className="ux-primary" to="/guest">
            Abrir mesa sem conta
          </RouterLink>
          <small>Seu progresso fica neste navegador.</small>
          <RouterLink to="/auth/cadastro">Criar conta</RouterLink>
          <small>Para jogar online e convidar o grupo.</small>
        </div>
      )}
    </div>
  );
}

export function Perspective({
  scene,
  View,
}: {
  scene: TabletopScene;
  View: React.ComponentType<{ scene: TabletopScene; audience: Audience; tab: string }>;
}) {
  const [index, set] = useState(0);
  return (
    <div className="ux perspective">
      <OptionTabs items={["Mestre", "Jogadores"]} index={index} choose={set} />
      <View
        scene={scene}
        audience={index ? "players" : "master"}
        tab={index ? "Cena transmitida" : "Mapa completo"}
      />
      <p aria-live="polite">
        {index
          ? "As áreas cobertas pela névoa continuam em segredo."
          : "Prepare as pistas e os inimigos antes de revelar o mapa."}
      </p>
      <RouterLink to="/guest">Experimentar sem conta</RouterLink>
    </div>
  );
}
