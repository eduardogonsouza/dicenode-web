import { FAN_NOTICE, LEGAL_LINKS, ORDEM_RIGHTS } from "../utils/legal/links";
import type { Film } from "./guides";
import { sizes } from "./media";

const LOGO =
  '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-linejoin="round" aria-hidden="true"><circle cx="32" cy="32" r="28.5" stroke-width="3"/><circle cx="32" cy="32" r="23" stroke-width="1.5" stroke-dasharray="2.2 2.6"/><path d="M32 14 47.6 23v18L32 50 16.4 41V23Z" stroke-width="2.6"/><path d="m32 23.5 8.5 15h-17Z" stroke-width="2.6"/></svg>DiceNode';
const PLUS =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
export const PLAY =
  '<svg class="tocar" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4v16a1 1 0 0 0 1.524.852l13-8a1 1 0 0 0 0-1.704l-13-8a1 1 0 0 0-1.524.852z"/></svg>';
const PAUSE =
  '<svg class="parar" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 4H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zM17 4h-2a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/></svg>';

const LISTEN =
  '<button class="botao ouvir" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 8a5 5 0 0 1 0 8M17.7 5a9 9 0 0 1 0 14M6 15H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h2l3.5-4.5A.8.8 0 0 1 11 5v14a.8.8 0 0 1-1.5.5L6 15"/></svg><span class="ligar">Ouvir com som</span><span class="calar">Tirar o som</span></button>';
const FILMS_WITH_SOUND = ["som"];

export const measures = ([width, height]: readonly [number, number]) =>
  `width="${width}" height="${height}"`;

export function picture(name: string, alt = "", extra = 'loading="lazy"') {
  const size = sizes[name];
  if (!size) throw new Error(`imagem sem medida: ${name}`);
  return `<img src="/midia/${name}" alt="${alt}" ${measures(size)} decoding="async" ${extra}>`;
}

export const film = ([name, width, height, label]: Film) =>
  `<video data-filme="${name}" src="/midia/${name}.mp4${FILMS_WITH_SOUND.includes(name) ? "?som" : ""}" poster="/midia/capa-${name}.webp" ${measures([width, height])} muted loop playsinline preload="none" aria-label="${label}"></video><button class="pausa" type="button" aria-pressed="false" aria-label="Pausar o vídeo">${PAUSE}${PLAY}</button>${FILMS_WITH_SOUND.includes(name) ? LISTEN : ""}`;

export const questionList = (items: string[][]) =>
  items
    .map(([ask, answer]) => `<details><summary>${ask}${PLUS}</summary><p>${answer}</p></details>`)
    .join("");

interface HeaderLink {
  href: string;
  label: string;
  current?: boolean;
}

const accountButtons =
  '<div class="acoes"><a class="botao entrar" href="/#entrar">Entrar</a><a class="botao" href="/auth/cadastro">Criar conta</a></div>';

export const pageHeader = (label: string, links: HeaderLink[], accounts: boolean) =>
  `<header class="topo"><a class="logo" href="/" aria-label="DiceNode, página inicial">${LOGO}</a><nav aria-label="${label}">${links
    .map(
      ({ href, label: name, current }) =>
        `<a href="${href}"${current ? ' aria-current="page"' : ""}>${name}</a>`,
    )
    .join("")}</nav>${accounts ? accountButtons : ""}</header>`;

export const pageFooter = () =>
  `<footer class="rodape"><div><a class="logo" href="/">${LOGO}</a><nav aria-label="Termos e créditos">${LEGAL_LINKS.map(({ to, label }) => `<a href="${to}">${label}</a>`).join("")}</nav></div><p>${ORDEM_RIGHTS} ${FAN_NOTICE} © ${new Date().getFullYear()} DiceNode, criado por <a href="/sobre">Eduardo “LesteOFF” Souza</a>.</p></footer>`;
