import { CONTACT_EMAIL } from "../utils/legal/links";
import {
  guides,
  heads,
  pathFor,
  systemPages,
  type Cover,
  type Guide,
  type Step,
  type SystemPage,
  type Table,
} from "./guides";
import { film, measures, picture, questionList } from "./markup";
import { sizes, steps, type Shot } from "./media";
import { guideSchema, pageSchema, type Crumb } from "./schema";

export interface ReadingPage {
  path: string;
  title: string;
  description: string;
  type: "article" | "website";
  social: { image: string; alt: string };
  schema: object;
  body: string;
  updated: string;
  images: string[];
}

const CROSS =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
const CHECK =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const PAPER_NAMES: Record<string, string> = {
  "carta-lacrada": "Carta fechada com lacre",
  "pagina-de-jornal-antigo": "Página de jornal antigo",
  "mapa-do-tesouro": "Mapa rabiscado à mão",
};
const PAPER_SPOTS = [
  "left:5%;top:16%;rotate:-7deg",
  "left:36%;top:7%;rotate:3deg",
  "left:66%;top:19%;rotate:-3deg",
];
const SOCIAL_ALTS: Record<string, string> = {
  "mapa-rpg-nevoa-de-guerra": "Mapa de uma mansão com parte das salas coberta pela névoa",
  "ficha-ordem-paranormal": "Etapa de atributos na criação de um agente",
  "rpg-presencial-na-tv": "Mapa revelado na tela dos jogadores",
  "musica-e-sons-para-rpg": "Painel de áudio da mesa com música e chuva",
  "pistas-e-documentos-para-rpg":
    "Ficha policial, conversa de celular e carta queimada criadas na Forja",
};
const EAGER = 'fetchpriority="high"';
const HOME: Crumb = { name: "Início", path: "/" };
const GUIDES: Crumb = { name: "Guias", path: "/guias" };
const SYSTEMS: Crumb = { name: "Sistemas", path: "/sistemas" };

const joined = <Item>(items: readonly Item[], render: (item: Item, index: number) => string) =>
  items.map(render).join("");
const framed = (media: string, className = "", cut = "") =>
  `<div class="quadro ${className}"${cut ? ` style="--corte:${cut}"` : ""}>${media}</div>`;
const phone = (media: string) => `<div class="celular">${framed(media)}</div>`;

const focusOf = ({ focus }: Shot, suffix: string) =>
  focus
    ? joined(["x", "y", "w", "h"], (side, index) => `--${side}${suffix}:${focus[index]}%;`)
    : "";

function photo(name: string, alt: string, lit = true) {
  const step = steps[name];
  if (!step) throw new Error(`passo sem imagem: ${name}`);
  const { wide, small } = step;
  const shapes = `--forma:${wide.shape.join("/")};--forma-cel:${small.shape.join("/")};`;
  return `<div class="foto" style="${shapes}${focusOf(wide, "")}${focusOf(small, "c")}"><picture><source media="(max-width: 760px)" srcset="/midia/passos/${name}-cel.webp" ${measures(small.size)}><img src="/midia/passos/${name}.webp" alt="${alt}" ${measures(wide.size)} loading="lazy" decoding="async"></picture>${lit && wide.focus ? '<span class="luz" aria-hidden="true"></span>' : ""}</div>`;
}

const screenPair = (kind: string, icon: string, name: string, note: string, tv: string) =>
  `<div class="par ${kind}"><h3>${icon}${name}</h3><p>${note}</p><div class="duas"><div>${picture("mestre.webp", "Mesa do mestre")}<span>Computador</span></div><div>${tv}<span>TV</span></div></div></div>`;
const tvShot = () =>
  `<img src="/midia/passos/tv-jogadores.webp" alt="A TV mostrando só o mapa revelado" ${measures(steps["tv-jogadores"]!.wide.size)} loading="lazy" decoding="async">`;
const screens = () =>
  `<div class="telas">${screenPair("errado", CROSS, "Duplicar", "A TV repete a sua mesa, com segredos e tudo.", picture("mestre.webp", "A TV repetindo a mesa do mestre"))}${screenPair("certo", CHECK, "Estender", "A TV mostra só o que o grupo pode ver.", tvShot())}</div>`;

const table = ({ head, rows }: Table) =>
  `<table><thead><tr>${joined(head, (item) => `<th scope="col">${item}</th>`)}</tr></thead><tbody>${joined(
    rows,
    ([name, ...cells]) =>
      `<tr><th scope="row">${name}</th>${joined(cells, (cell, index) => `<td data-nome="${head[index + 1]}">${cell}</td>`)}</tr>`,
  )}</tbody></table>`;

const proofs = (papers: string[][]) =>
  `<div class="provas">${joined(
    papers,
    ([name = "", label]) =>
      `<div>${picture(`papel-${name}.webp`, PAPER_NAMES[name])}<strong>${label}</strong></div>`,
  )}</div>`;

function stepMedia(step: Step) {
  if (step.photo) return photo(step.photo, step.alt ?? "");
  if (step.film) return phone(film(step.film));
  return step.screens ? screens() : proofs(step.papers ?? []);
}
const figure = (step: Step) =>
  `<figure>${stepMedia(step)}${step.film ? "" : `<figcaption>${step.caption}</figcaption>`}</figure>`;

const longDate = (value: string) =>
  new Date(value + "T12:00:00").toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

function readingTime(guide: Guide) {
  const read = [
    guide.intro,
    guide.summary,
    guide.needs,
    guide.steps.map((step) => [step.name, step.text, step.table?.rows]),
    guide.example,
    guide.checklist?.items,
    guide.problems,
  ];
  const words = JSON.stringify(read)
    .replace(/<[^>]+>/g, "")
    .split(/\s+/).length;
  return `${Math.max(2, Math.round(words / 200))} min de leitura`;
}

const coverArt = ({ image = "", kind, at, papers }: Cover) =>
  papers
    ? joined(papers, (name, index) =>
        picture(
          `papel-${name}.webp`,
          "",
          `loading="lazy" class="papel" style="${PAPER_SPOTS[index]}"`,
        ),
      )
    : picture(
        image,
        "",
        `loading="lazy" class="${kind}"${at ? ` style="object-position:${at}"` : ""}`,
      );

const card = (guide: Guide, size: string, level: "h2" | "h3") =>
  `<a class="guia ${size}" href="${pathFor(guide)}"><div class="capa">${coverArt(guide.cover)}</div><div><${level}>${guide.title}</${level}><p>${guide.intro}</p><p class="dados">${readingTime(guide)}</p></div></a>`;
const thirds = (items: Guide[]) => joined(items, (guide) => card(guide, "terco", "h3"));

const trailNav = (trail: Crumb[]) =>
  `<nav class="trilha" aria-label="Você está em">${joined(trail, ({ name, path }) => `<a href="${path}">${name}</a>`)}</nav>`;
const action = ([label, href]: string[], main = true) =>
  `<a class="botao${main ? " principal" : ""}" href="${href}">${label}</a>`;
const invite = (title: string, button: string[]) =>
  `<section class="convite">${picture("mapa.webp")}<h2>${title}</h2>${action(button)}</section>`;

function guideHead(guide: Guide) {
  const { hero } = guide;
  const title = `<h1>${guide.title}</h1>`;
  const about = `<p class="entrada">${guide.intro}</p><p class="dados">${guide.steps.length} passos · ${readingTime(guide)} · Atualizado em <time datetime="${guide.updated}">${longDate(guide.updated)}</time><br>Por <a href="/sobre">Eduardo “LesteOFF” Souza</a></p>${action(guide.action)}`;
  const media = hero.film
    ? film(hero.film)
    : picture(hero.image?.[0] ?? "", hero.image?.[3], EAGER);
  return hero.tall
    ? `<header class="capitulo lado"><div>${title}${about}</div>${framed(media)}</header>`
    : `<header class="capitulo">${title}<div>${about}</div></header>${framed(media, "larga" + (hero.image ? " nua" : ""), hero.cut)}`;
}

const stepSection = (step: Step, index: number) =>
  `<section class="passo" id="passo-${index + 1}"><span class="numero" aria-hidden="true">${index + 1}</span><div><h2>${step.name}</h2><div class="texto">${joined(step.text, (part) => `<p>${part}</p>`)}</div></div>${figure(step)}${step.table ? `<div class="tabela">${table(step.table)}</div>` : ""}</section>`;

const checklist = ({ name, items }: NonNullable<Guide["checklist"]>) =>
  `<section class="exemplo"><h2>${name}</h2><ul class="lista">${joined(items, (item) => `<li>${CHECK}${item}</li>`)}</ul></section>`;

function guidePage(guide: Guide): ReadingPage {
  const trail = [HOME, GUIDES];
  const path = pathFor(guide);
  const others = guides.filter((item) => item !== guide).slice(0, 3);
  return {
    path,
    title: guide.seoTitle,
    description: guide.description,
    type: "article",
    social: { image: guide.slug, alt: SOCIAL_ALTS[guide.slug] ?? guide.title },
    schema: guideSchema(guide, [...trail, { name: guide.title, path }]),
    updated: guide.updated,
    images: [
      `/social/${guide.slug}.jpg`,
      ...guide.steps.flatMap(({ photo: name }) => (name ? [`/midia/passos/${name}.webp`] : [])),
    ],
    body: `${trailNav(trail)}<article>${guideHead(guide)}
<div class="corpo"><nav class="indice" aria-label="Neste guia"><h2>Neste guia</h2>${joined(guide.steps, (step, index) => `<a href="#passo-${index + 1}" aria-current="${index === 0}"><span>${index + 1}</span>${step.name}</a>`)}</nav>
<div><section class="antes"><div><h2>Em resumo</h2><p>${guide.summary}</p></div><div><h2>Do que você precisa</h2><ul>${joined(guide.needs, (item) => `<li>${item}</li>`)}</ul></div></section>
${joined(guide.steps, stepSection)}
<section class="exemplo"><h2>${guide.example.name}</h2><p>${guide.example.text}</p>${table(guide.example)}</section>${guide.checklist ? checklist(guide.checklist) : ""}
<section class="ajuda"><h2>Dúvidas e problemas comuns</h2><dl>${joined(guide.problems, ([name, answer]) => `<div><dt>${name}</dt><dd>${answer}</dd></div>`)}</dl></section></div></div></article>
${invite(guide.system ? "Crie o seu agente." : "Experimente na sua mesa.", guide.action)}
<section class="mais"><h2>Continue preparando</h2><div class="grade">${thirds(others)}</div></section>`,
  };
}

const lastUpdate = guides
  .map((guide) => guide.updated)
  .sort()
  .at(-1)!;

const sheetBand = `<section class="faixa"><div class="texto"><h2>Quatro sistemas com ficha pronta</h2><p>Ordem Paranormal, Fantasia medieval, Sobrevivência Zumbi e o modo Livre, cada um com guia de criação, Catálogo e Homebrew.</p>${action(["Ver os sistemas", "/sistemas"], false)}</div>${picture("capa-ficha.webp", "Ficha de RPG aberta no celular")}</section>`;

function indexPage(): ReadingPage {
  const [first, ...rest] = guides as [Guide, ...Guide[]];
  const head = heads.guias;
  const link = pathFor(first);
  return {
    path: "/guias",
    title: head.seoTitle,
    description: head.description,
    type: "website",
    social: { image: "guias", alt: "Jornal antigo, bilhete e carta lacrada criados no DiceNode" },
    schema: pageSchema("CollectionPage", "/guias", head, [HOME, GUIDES]),
    updated: lastUpdate,
    images: ["/social/guias.jpg"],
    body: `${trailNav([HOME])}
<header class="capitulo"><h1>Guias para jogar e mestrar RPG</h1><div><p class="entrada">Aqui você aprende a preparar mapas, pistas, sons e fichas no DiceNode, com imagens de cada passo.</p></div></header>
<section class="destaque">${framed(film(first.hero.film!))}<div><h2><a href="${link}">${first.title}</a></h2><p>${first.intro}</p><p class="dados">${first.steps.length} passos · ${readingTime(first)}</p>${action(["Ler o guia", link])}</div></section>
<div class="grade">${joined(rest, (guide, index) => card(guide, index % 3 === 0 ? "maior" : "", "h2"))}</div>
${sheetBand}`,
  };
}

function systemMedia({
  table: rows,
  film: clip,
  photo: shot,
  alt,
}: SystemPage["sections"][number]) {
  if (rows) return table(rows);
  return clip ? framed(film(clip)) : photo(shot ?? "", alt ?? "", false);
}

const systemHero = (hero: SystemPage["hero"]) =>
  hero.film ? phone(film(hero.film)) : phone(picture(hero.image![0], hero.image![1], EAGER));

const systemCredit = (credit?: SystemPage["credit"]) =>
  credit
    ? `<section class="licenca" aria-label="Licença e créditos">${joined(credit.lines, (line) => `<p>${line}</p>`)}${credit.link ? `<a href="${credit.link[1]}">${credit.link[0]}</a>` : ""}</section>`
    : "";

function systemPage(item: SystemPage): ReadingPage {
  const trail = [HOME, SYSTEMS];
  const path = pathFor(item);
  const head = { seoTitle: item.seoTitle, description: item.description };
  return {
    path,
    title: head.seoTitle,
    description: head.description,
    type: "website",
    social: { image: item.slug, alt: item.socialAlt },
    schema: pageSchema("CollectionPage", path, head, [...trail, { name: item.title, path }]),
    updated: lastUpdate,
    images: [
      `/social/${item.slug}.jpg`,
      ...item.sections.flatMap(({ photo: name }) => (name ? [`/midia/passos/${name}.webp`] : [])),
    ],
    body: `${trailNav(trail)}
<header class="capitulo lado"><div><h1>${item.title}</h1><p class="entrada">${item.intro}</p><p class="dados">${item.edition}</p>${action(item.action)}</div>${systemHero(item.hero)}</header>
<div>${joined(item.sections, (part) => `<section class="assunto${part.table ? " comparar" : ""}"><div class="texto"><h2>${part.name}</h2>${joined(part.text, (line) => `<p>${line}</p>`)}${part.link ? `<a href="${part.link[1]}">${part.link[0]}</a>` : ""}</div>${systemMedia(part)}</section>`)}</div>
${systemCredit(item.credit)}
<section class="duvidas"><h2>Perguntas comuns</h2><div>${questionList(item.questions)}</div></section>
<section class="mais"><h2>Guias para a sessão</h2><div class="grade">${thirds(guides.slice(0, 3))}</div></section>`,
  };
}

const systemCard = (item: SystemPage) =>
  `<a class="sistema" href="${pathFor(item)}"><div class="capa-sistema">${picture(item.cover, "", 'loading="lazy"')}</div><div><h2>${item.name}</h2><p class="sub">${item.pitch}</p><p>${item.summary}</p></div></a>`;

function systemsPage(): ReadingPage {
  const head = heads.sistemas;
  return {
    path: "/sistemas",
    title: head.seoTitle,
    description: head.description,
    type: "website",
    social: { image: "ordem-paranormal", alt: "Ficha de um agente aberta no celular" },
    schema: pageSchema("CollectionPage", "/sistemas", head, [HOME, SYSTEMS]),
    updated: lastUpdate,
    images: systemPages.map((item) => `/midia/${item.cover}`),
    body: `${trailNav([HOME])}
<header class="capitulo"><h1>${head.seoTitle}</h1><div><p class="entrada">${head.description}</p></div></header>
<section class="sistemas" aria-label="Sistemas disponíveis">${joined(systemPages, systemCard)}</section>
<section class="mais"><h2>Guias para a sessão</h2><div class="grade">${thirds(guides.slice(0, 3))}</div></section>`,
  };
}

function aboutPage(): ReadingPage {
  const head = heads.sobre;
  const [first, second, ...rest] = guides as [Guide, Guide, ...Guide[]];
  return {
    path: "/sobre",
    title: head.seoTitle,
    description: head.description,
    type: "website",
    social: { image: "sobre", alt: "Mesa do mestre durante um combate" },
    schema: pageSchema("AboutPage", "/sobre", head, [
      HOME,
      { name: "Sobre o DiceNode", path: "/sobre" },
    ]),
    updated: lastUpdate,
    images: ["/social/sobre.jpg"],
    body: `${trailNav([HOME])}
<header class="capitulo"><h1>Feito por um mestre que não achou a mesa que queria</h1><div><p class="entrada">O DiceNode é uma mesa virtual de RPG. O mestre monta as cenas, conduz o combate e escolhe o que aparece na tela dos jogadores. As fichas, os itens e as criaturas da campanha ficam no mesmo lugar.</p></div></header>
${framed(picture("quadro-tv.webp", "Tela do mestre ao lado da TV dos jogadores", EAGER), "larga nua")}
<section class="carta"><div class="agente"><div class="letra" aria-hidden="true">E</div><div><strong>Eduardo “LesteOFF” Souza</strong><span>Criador do DiceNode</span></div></div>
<div><h2>Olá, eu sou o Eduardo.</h2><p>Conheci o RPG por amigos que me incentivavam a ler e estudar sobre ele. Com o tempo fui pegando cada vez mais gosto, até conhecer Ordem Paranormal. Desde o primeiro momento achei incrível: um universo cheio de possibilidades e ideias, de coisas para criar e simplesmente se divertir.</p><p>Juntei um grupo de amigos e virei mestre de uma campanha, mas sentia que faltava algo: uma mesa virtual, um lugar para olharmos as fichas e os itens e para eu compartilhar os itens que criava. Procurei bastante e não achei, então decidi criar este site.</p><p>Desde então, venho melhorando o DiceNode o máximo que posso.</p></div></section>
<section class="nome"><p class="velho">Things of the Master</p><p class="novo">DiceNode</p><small>O primeiro nome era um pouco longo.</small></section>
<section class="mais"><h2>O que já dá para fazer</h2><div class="grade">${card(first, "maior", "h3")}${card(second, "", "h3")}${thirds(rest)}</div></section>
<section class="depois"><div><h2>O que vem depois</h2><p>Hoje o site já traz ficha e catálogo para Ordem Paranormal, Fantasia medieval e Sobrevivência Zumbi, além do modo Livre para montar fichas do seu jeito. A ideia daqui para frente é trazer outros jogos e evoluir o modo Livre até um criador completo de sistemas, com contas próprias.</p></div><div><h2>Fale comigo</h2><p>Achou um erro, tem uma ideia ou quer contar como foi a sessão? Escreva para mim.</p>${action([CONTACT_EMAIL, `mailto:${CONTACT_EMAIL}`], false)}</div></section>
${invite("Monte a sua primeira mesa.", ["Abrir mesa rápida", "/guest"])}`,
  };
}

export const readingPages = [
  indexPage(),
  ...guides.map(guidePage),
  systemsPage(),
  ...systemPages.map(systemPage),
  aboutPage(),
];

export const homeImages = ["/social/inicial.jpg", "/midia/quadro-parado.webp"].concat(
  Object.keys(sizes)
    .filter((name) => name.startsWith("papel-"))
    .map((name) => `/midia/${name}`),
);
