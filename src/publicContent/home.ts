import { questions } from "./entry";
import { PLAY, film, pageFooter, pageHeader, picture, questionList } from "./markup";

const SECTIONS = [
  { href: "#combate", label: "Mesa" },
  { href: "#ficha", label: "Fichas" },
  { href: "#forja", label: "Forja" },
  { href: "#guias", label: "Guias" },
  { href: "#duvidas", label: "Dúvidas" },
];

const paper = (name: string, turn: number, label: string, lying = false) =>
  picture(
    `papel-${name}.webp`,
    label,
    `loading="lazy" style="--g:${turn}deg"${lying ? ' class="deitada"' : ""}`,
  );

const loose = (name: string, place: string) =>
  picture(`papel-${name}.webp`, "", `loading="lazy" class="papel" style="${place}"`);

const guideCard = (slug: string, size: string, cover: string, title: string, text: string) =>
  `<a class="guia ${size}" href="/guias/${slug}"><div class="capa">${cover}</div><div><h3>${title}</h3><p>${text}</p></div></a>`;

const opening = (accounts: boolean) => `<div class="abertura" data-abertura>
<div class="palco" data-palco>
<canvas role="img" aria-label="Mapa de uma mansão. Os personagens entram, a névoa abre sala por sala e a cena aparece na tela do mestre e na TV dos jogadores."></canvas>
${picture("quadro-parado.webp", "Mapa de uma mansão com parte das salas coberta pela névoa", 'class="parado" fetchpriority="high"')}
<div class="veu" data-de="0" data-ate="0.47"></div>
<div class="fala primeira" data-de="0" data-ate="0.13">
<h1>Mesa virtual de RPG, pronta em um clique</h1>
<p>Mapa com névoa, fichas de RPG com catálogo e uma tela separada para os jogadores, tudo no navegador.</p>
<div class="botoes"><a class="botao principal" href="/guest">${PLAY.replace(' class="tocar"', "")}Abrir uma mesa agora</a>${accounts ? '<a class="botao" href="/auth/cadastro">Criar conta grátis</a>' : ""}</div>
<p class="nota">Sem conta, a mesa fica salva neste navegador e funciona sem internet.</p>
</div>
<div class="fala" data-de="0.13" data-ate="0.28"><h2>Coloque o grupo no&nbsp;mapa.</h2><p>Escolha a imagem do mapa, arraste os tokens e a cena está pronta.</p></div>
<div class="fala" data-de="0.28" data-ate="0.47"><h2>Revele uma sala de cada&nbsp;vez.</h2><p>Os jogadores só enxergam os cômodos que você já abriu.</p></div>
<div class="fala centro" data-de="0.47" data-ate="0.69"><h2>Esta é a tela do mestre.</h2><p>Para você a névoa é transparente, então dá para ver o zumbi no porão.</p></div>
<div class="fala centro" data-de="0.69" data-ate="0.885"><h2>E esta é a tela dos jogadores.</h2><p>Pode ser a TV da sala ou o navegador de cada um. Para eles, o porão ainda está escuro.</p></div>
<div class="fala centro" data-de="0.885" data-ate="1"><h2>Quando alguém abrir a porta, revele.</h2><p>O zumbi aparece para todo mundo na mesma hora.</p></div>
<button class="lanterna" data-lanterna type="button" aria-label="Guilhermina. Arraste, ou use as setas, para iluminar o mapa."></button>
<p class="dica" data-dica aria-hidden="true">Arraste a Guilhermina para iluminar</p>
<a class="adiante" data-adiante href="#combate"><span class="seta"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg></span><span data-convite>Role para ver como funciona</span></a>
<div class="avanco" aria-hidden="true"><i data-avanco></i></div>
</div>
</div>`;

const combat = `<section class="combate" id="combate" aria-labelledby="t-combate">
<div class="texto"><h2 id="t-combate">Conduza o combate sem sair do mapa.</h2><p>A ordem de ação fica ao lado da cena. Dali você passa a vez, tira pontos de vida e marca condições, sempre vendo a vida de cada um.</p></div>
<div class="quadro">${film(["combate", 1440, 900, "Combate no DiceNode: a Guilhermina entra no porão, o zumbi perde pontos de vida e a vez passa"])}</div>
</section>`;

const sheet = `<section class="ficha" id="ficha" aria-labelledby="t-ficha">
<div class="celular"><div class="quadro">${film(["ficha", 780, 1688, "Ficha de Ordem Paranormal no celular rolando uma perícia e um ataque crítico"])}</div></div>
<div class="texto">
<h2 id="t-ficha">Role os dados direto da ficha.</h2>
<p>A ficha funciona bem no celular em <a class="discreto" href="/sistemas/ordem-paranormal">Ordem Paranormal</a>, <a class="discreto" href="/sistemas/fantasia-5e">Fantasia medieval</a>, <a class="discreto" href="/sistemas/sobrevivencia-zumbi">Sobrevivência Zumbi</a> e no modo <a class="discreto" href="/sistemas/livre">Livre</a>, com as barras principais sempre no pé da tela.</p>
<ol class="passos" data-passos="ficha">
<li><button type="button" data-tempo="0" aria-current="true"><strong>Abra a ficha</strong><span>Atributos, perícias, combate e magias ou rituais ficam em abas.</span></button></li>
<li><button type="button" data-tempo="2.9"><strong>Toque em uma perícia</strong><span>O bônus já entra na conta e você vê o resultado de cada dado.</span></button></li>
<li><button type="button" data-tempo="6.9"><strong>Faça um ataque</strong><span>O teste e o dano saem juntos. Se for crítico, o dano já vem multiplicado.</span></button></li>
</ol>
</div>
</section>`;

const forge = `<section class="forja" id="forja" aria-labelledby="t-forja">
<div class="texto"><h2 id="t-forja">Crie cartas, jornais e outras pistas.</h2><p>A Forja tem mais de 200 modelos prontos, de laudos a conversas de celular. Escolha um, troque o texto e mostre aos jogadores.</p></div>
<div class="mural">
<div class="fila">${[
  paper("cartaz-de-desaparecida", -3, "Cartaz de desaparecida"),
  paper("ficha-policial", 2, "Ficha policial", true),
  paper("bilhete-dobrado", -1.5, "Bilhete dobrado"),
  paper("quadro-de-investigacao", 1.5, "Quadro de investigação", true),
  paper("pagina-de-jornal-antigo", -2, "Página de jornal antigo"),
  paper("conversa-no-celular", 3, "Conversa no celular"),
  paper("carta-de-ameaca", -2.5, "Carta de ameaça"),
  paper("foto-instantanea", 2, "Foto instantânea"),
].join("")}</div>
<div class="fila dois">${[
  paper("carta-lacrada", 2, "Carta lacrada"),
  paper("quadro-de-camera-de-seguranca", -1.5, "Câmera de segurança", true),
  paper("pagina-de-grimorio", 2.5, "Página de grimório"),
  paper("tabloide-sensacionalista", -2, "Tabloide sensacionalista"),
  paper("mapa-do-tesouro", 1.5, "Mapa do tesouro", true),
  paper("dossie-confidencial", -3, "Dossiê confidencial"),
  paper("bilhete-de-resgate", 2, "Bilhete de resgate"),
  paper("carta-queimada", -1.5, "Carta queimada"),
].join("")}</div>
</div>
<div class="quadro">${film(["forja", 1440, 900, "Editor da Forja: o texto de um bilhete amassado é trocado"])}</div>
</section>`;

const sound = `<section class="som" id="som" aria-labelledby="t-som">
<div class="texto"><h2 id="t-som">Dê uma trilha para cada&nbsp;cena.</h2><p>Música, ambiente, efeitos, vozes e narração têm volumes separados. Se alguém fala, a música abaixa sozinha e depois volta.</p><p>Quando você troca de cena, a música troca junto, sem corte seco.</p></div>
<div class="quadro">${film(["som", 760, 1140, "Painel de áudio tocando uma música e a chuva ao mesmo tempo"])}</div>
</section>`;

const guideSection = `<section class="guias" id="guias" aria-labelledby="t-guias">
<header><h2 id="t-guias">Guias para preparar a sessão</h2><a href="/guias">Ver todos os guias</a></header>
<div class="grade">${[
  guideCard(
    "mapa-rpg-nevoa-de-guerra",
    "maior",
    picture("quadro-nevoa.webp", "", 'loading="lazy" class="cheia"'),
    "Como usar névoa de guerra no mapa de RPG",
    "Esconda partes do mapa e revele cada sala quando o grupo entrar.",
  ),
  guideCard(
    "ficha-ordem-paranormal",
    "",
    picture("capa-ficha.webp", "", 'loading="lazy" class="fone"'),
    "Como criar uma ficha de Ordem Paranormal",
    "Monte seu agente em cinco etapas e entenda de onde vem cada número.",
  ),
  guideCard(
    "musica-e-sons-para-rpg",
    "terco",
    picture("capa-som.webp", "", 'loading="lazy" class="painel"'),
    "Como usar música e sons na sessão de RPG",
    "Organize as músicas e faça um som tocar quando o grupo entra em uma sala.",
  ),
  guideCard(
    "rpg-presencial-na-tv",
    "terco",
    picture("quadro-tv.webp", "", 'loading="lazy" class="cheia" style="object-position:100% 50%"'),
    "Como jogar RPG presencial com o mapa na TV",
    "Controle a sessão no computador e mostre o mapa ao grupo na TV.",
  ),
  guideCard(
    "pistas-e-documentos-para-rpg",
    "terco",
    loose("pagina-de-jornal-antigo", "left:5%;top:16%;rotate:-7deg") +
      loose("bilhete-de-resgate", "left:36%;top:7%;rotate:3deg") +
      loose("carta-lacrada", "left:66%;top:19%;rotate:-3deg"),
    "Como criar pistas e documentos para RPG",
    "Crie documentos na Forja e mostre quando os jogadores encontrarem.",
  ),
].join("")}</div>
</section>`;

const doubts = `<section class="duvidas" id="duvidas" aria-labelledby="t-duvidas">
<h2 id="t-duvidas">Dúvidas sobre a mesa virtual</h2>
<div>${questionList(questions)}</div>
</section>`;

const closing = (accounts: boolean) => `<section class="fecho" aria-labelledby="t-fecho">
${picture("mapa.webp")}
<h2 id="t-fecho">Monte a sua primeira mesa.</h2>
<p>A mesa rápida abre na hora, sem conta. Para guardar fichas e campanhas, entre na sua.</p>
<div class="botoes"><a class="botao principal" href="/guest">Abrir mesa rápida</a>${accounts ? '<a class="botao" href="/#entrar">Entrar na conta</a>' : ""}</div>
</section>`;

export const homeMarkup = (
  accounts: boolean,
) => `<a class="pular" href="#combate">Pular a animação</a>
${picture("mapa.webp", "", 'class="fonte" data-mapa aria-hidden="true" fetchpriority="low"')}
${picture("mestre.webp", "", 'class="fonte" data-mestre aria-hidden="true" fetchpriority="low"')}
${pageHeader("Seções", SECTIONS, accounts)}
<main id="inicio">
${[opening(accounts), combat, sheet, forge, sound, guideSection, doubts, closing(accounts)].join("\n")}
</main>
${pageFooter()}`;
