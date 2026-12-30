import type { Plugin, Connect } from "vite";
import { articles, systems, pages, pathFor, host } from "./src/publicContent/guides";
import { heading, title, description, notice, questions, guides } from "./src/publicContent/entry";
import { shells } from "./src/publicContent/shells";
import { LEGAL_LINKS } from "./src/utils/legal/links";

const url = host + "/";
const publisher = {
  "@type": "Organization",
  "@id": url + "#org",
  name: "DiceNode",
  url,
  logo: url + "icon-512.png",
};
const homeSchema = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": url + "#site", name: "DiceNode", url, inLanguage: "pt-BR" },
    publisher,
    {
      "@type": "WebPage",
      url,
      name: title,
      description,
      inLanguage: "pt-BR",
      isPartOf: { "@id": url + "#site" },
      mainEntity: { "@id": url + "#app" },
    },
    {
      "@type": "WebApplication",
      "@id": url + "#app",
      name: "DiceNode",
      url,
      description,
      inLanguage: "pt-BR",
      applicationCategory: "GameApplication",
      operatingSystem: "Web",
      offers: { "@type": "Offer", price: "0", priceCurrency: "BRL" },
      publisher: { "@id": url + "#org" },
      featureList: guides.map(([, name]) => name),
    },
  ],
};

const escape = (value: string) =>
  value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");

const linkList = (items: { href: string; label: string }[]) =>
  items.map(({ href, label }) => `<a href="${href}">${label}</a>`).join("");
const legalLinks = linkList(LEGAL_LINKS.map(({ to, label }) => ({ href: to, label })));
const guideLinks = linkList(articles.map((item) => ({ href: pathFor(item), label: item.title })));
const systemLinks = linkList(
  systems.map((item) => ({ href: pathFor(item), label: `${item.title} · ${item.edition}` })),
);
const questionList = (items: string[][]) =>
  items.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("");

interface ShellHead {
  path: string;
  title: string;
  description: string;
  schema?: object;
}

function fillShell(html: string, page: ShellHead, content: string) {
  const address = host + page.path;
  const summary = escape(page.description);
  const head = `<noscript><link rel="stylesheet" href="/reading.css"></noscript>
 <style>@media screen and (scripting:enabled){html{background:#080808}.public-intro{display:none}}</style>
 <title>${page.title}</title>
 <link rel="canonical" href="${address}">
 <meta property="og:locale" content="pt_BR">
 <meta name="twitter:title" content="${page.title}">
 <meta name="twitter:description" content="${summary}">
 <meta name="twitter:image" content="${url}og-image.png">
 ${page.schema ? `<script type="application/ld+json">${JSON.stringify(page.schema)}</script>` : ""}`;
  return html
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, "")
    .replace("<title>DiceNode</title>", head)
    .replace(
      /(<meta\s+(?:name="description"|property="og:description")\s+content=")[^"]*/g,
      "$1" + summary,
    )
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*/, "$1" + page.title)
    .replace(/(<meta\s+property="og:url"\s+content=")[^"]*/, "$1" + address)
    .replace(
      '<div id="root"></div>',
      `<div id="root"><main class="public-intro">${content}</main></div>`,
    );
}

export function entryHtml(html: string) {
  return fillShell(
    html,
    { path: "/", title, description, schema: homeSchema },
    `<h1>${heading}</h1><p>${description}</p>
 <nav aria-label="Começar"><a href="/guest">Abrir mesa sem conta</a> <a href="/auth/cadastro">Criar conta</a></nav>
 ${guides.map(([id, name, text]) => `<section id="${id}"><h2>${name}</h2><p>${text}</p></section>`).join("")}
 <nav aria-label="Sistemas">${systemLinks}</nav>
 <nav id="guias" aria-label="Mais guias">${guideLinks}</nav>
 <h2 id="duvidas">Dúvidas sobre a mesa virtual</h2>${questionList(questions)}
 <nav aria-label="Termos e créditos">${legalLinks}</nav>
 <p>${notice}</p>`,
  );
}

function shellHtml(html: string, shell: (typeof shells)[number]) {
  return fillShell(
    html,
    shell,
    `<h1>${shell.heading}</h1><p>${shell.description}</p>
 <nav aria-label="Mais páginas"><a href="/">Página inicial</a><a href="/guias">Guias</a>${legalLinks}</nav>`,
  );
}

const appHtml = (html: string) =>
  html.replace(
    "<title>DiceNode</title>",
    '<meta name="robots" content="noindex"><title>DiceNode</title>',
  );

function htmlFor(html: string, path: string) {
  if (path === "/" || path === "/index.html") return entryHtml(html);
  const shell = shells.find((item) => item.path === path);
  return shell ? shellHtml(html, shell) : appHtml(html);
}

interface ReadingPage extends ShellHead {
  trail: { path: string; name: string }[];
  body: string;
  type: string;
}

function readingHtml(page: ReadingPage) {
  const address = host + page.path;
  const summary = escape(page.description);
  const name = page.title + " | DiceNode";
  const trail = [{ path: "/", name: "Início" }, ...page.trail];
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [...trail, { path: page.path, name: page.title }].map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: host + item.path,
    })),
  };
  return `<!doctype html>
<html lang="pt-BR"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#080808">
<title>${name}</title>
<meta name="description" content="${summary}">
<link rel="canonical" href="${address}">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml" sizes="any">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="${page.type}">
<meta property="og:site_name" content="DiceNode">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${name}">
<meta property="og:description" content="${summary}">
<meta property="og:url" content="${address}">
<meta property="og:image" content="${url}og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${name}">
<meta name="twitter:description" content="${summary}">
<meta name="twitter:image" content="${url}og-image.png">
<link rel="preload" href="/fonts/libre-franklin-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/reading.css">
<script type="application/ld+json">${JSON.stringify(page.schema)}</script>
<script type="application/ld+json">${JSON.stringify(breadcrumbs)}</script>
</head><body>
<header><a href="/"><img src="/favicon.svg" width="26" height="26" alt="">DiceNode</a><a href="/guest">Abrir uma mesa agora</a></header>
<nav class="trail" aria-label="Você está em">${linkList(trail.map((item) => ({ href: item.path, label: item.name })))}</nav>
<main>${page.body}</main>
<footer><nav aria-label="Termos e créditos">${legalLinks}</nav></footer>
</body></html>`;
}

const sectionList = (items: string[][]) =>
  items.map(([name, text]) => `<section><h2>${name}</h2><p>${text}</p></section>`).join("");

export function guidePage(page: (typeof pages)[number]) {
  const path = pathFor(page);
  const isSystem = "edition" in page;
  const system = isSystem ? page : systems.find((item) => item.slug === page.system);
  const related = articles.filter(
    (item) => item !== page && (!isSystem || !item.system || item.system === page.slug),
  );
  const schema = {
    "@context": "https://schema.org",
    "@type": isSystem ? "CollectionPage" : "Article",
    headline: page.title,
    inLanguage: "pt-BR",
    url: host + path,
    mainEntityOfPage: host + path,
    description: page.intro,
    image: url + "og-image.png",
    datePublished: page.published,
    dateModified: page.updated,
    author: publisher,
    publisher,
    isPartOf: { "@type": "WebSite", name: "DiceNode", url },
  };
  const relatedLinks = linkList(
    related.map((item) => ({ href: pathFor(item), label: item.title })),
  );
  const body = isSystem
    ? `<article><p>${page.edition}</p><h1>${page.title}</h1><p class="intro">${page.intro}</p>
<a class="primary" href="/#entrar">Entrar para criar ou importar uma ficha</a>
${sectionList(page.sections)}
<h2>Perguntas comuns</h2>${questionList(page.questions)}</article>`
    : `<article>${system ? `<a href="${pathFor(system)}">${system.title} · ${system.edition}</a>` : ""}<h1>${page.title}</h1><p class="intro">${page.intro}</p>
<a class="primary" href="${page.action[1]}">${page.action[0]}</a>
<ol>${page.steps.map(([name, text]) => `<li><h2>${name}</h2><p>${text}</p></li>`).join("")}</ol>
<p class="tip">${page.tip}</p></article>`;
  return readingHtml({
    path,
    title: page.title,
    description: page.intro,
    type: "article",
    schema,
    trail: [isSystem ? { path: "/sistemas", name: "Sistemas" } : { path: "/guias", name: "Guias" }],
    body: `${body}
<nav aria-label="Guias"><h2>${isSystem ? "Guias para a sessão" : "Outros guias"}</h2>${relatedLinks}</nav>
${system ? `<p><small>${system.notice}</small></p>` : ""}`,
  });
}

function indexPage(path: string, name: string, intro: string, links: string) {
  return readingHtml({
    path,
    title: name,
    description: intro,
    type: "website",
    schema: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name,
      description: intro,
      inLanguage: "pt-BR",
      url: host + path,
    },
    trail: [],
    body: `<h1>${name}</h1><p class="intro">${intro}</p><nav aria-label="${name}">${links}</nav>`,
  });
}

const missing =
  '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Página não encontrada | DiceNode</title><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/reading.css"><main><h1>Página não encontrada</h1><p>Este endereço não existe ou mudou de lugar.</p><nav aria-label="Continuar"><a href="/">Voltar ao início</a><a href="/guias">Ver guias disponíveis</a></nav></main></html>';

const routes = new Map([
  ...pages.map((page): [string, string] => [pathFor(page), guidePage(page)]),
  [
    "/guias",
    indexPage(
      "/guias",
      "Guias para jogar e mestrar RPG",
      "Passo a passo para preparar mapas, pistas, sons e fichas antes da sessão.",
      guideLinks,
    ),
  ],
  [
    "/sistemas",
    indexPage(
      "/sistemas",
      "Sistemas de RPG no DiceNode",
      "Veja para quais sistemas o DiceNode tem ficha, catálogo de regras e guias.",
      systemLinks,
    ),
  ],
]);

const lastUpdate = pages
  .map((page) => page.updated)
  .sort()
  .at(-1)!;
const sitemapEntry = (path: string, updated?: string) =>
  `<url><loc>${host + path}</loc>${updated ? `<lastmod>${updated}</lastmod>` : ""}</url>`;
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[
  sitemapEntry("/", lastUpdate),
  sitemapEntry("/guias", lastUpdate),
  sitemapEntry("/sistemas", lastUpdate),
  ...pages.map((page) => sitemapEntry(pathFor(page), page.updated)),
  ...shells.map((shell) => sitemapEntry(shell.path)),
].join("\n")}
</urlset>
`;

const serve: Connect.NextHandleFunction = (req, res, next) => {
  const path = req.url?.split("?")[0]?.replace(/\/$/, "") ?? "";
  if (path === "/sitemap.xml") {
    res.setHeader("Content-Type", "application/xml");
    res.end(sitemap);
    return;
  }
  if (!/^\/(guias|sistemas)(\/|$)/.test(path)) return next();
  const html = routes.get(path);
  res.statusCode = html ? 200 : 404;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(html ?? missing);
};

function securityPolicy(apiBaseUrl: string) {
  const api = apiBaseUrl && new URL(apiBaseUrl).origin;
  const storage = "https://*.r2.cloudflarestorage.com";
  return [
    "default-src 'self'",
    "script-src 'self' https://www.youtube.com",
    "frame-src https://www.youtube.com https://www.youtube-nocookie.com",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    `img-src 'self' data: blob: ${api} ${storage}`,
    `connect-src 'self' data: blob: ${api} ${api.replace(/^http/, "ws")} ${storage}`,
    "media-src 'self' data: blob: https: http:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

export function publicPages(apiBaseUrl: string): Plugin {
  return {
    name: "dicenode-public-pages",
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        if (ctx.server) {
          return ctx.server.config.plugins.some((p) => p.name === "comparador-local")
            ? html
            : htmlFor(html, ctx.originalUrl?.split(/[?#]/)[0] ?? "/");
        }
        return html.replace(
          /<meta charset="UTF-8" \/>/i,
          (charset) =>
            `${charset}\n    <meta http-equiv="Content-Security-Policy" content="${securityPolicy(apiBaseUrl)}" />`,
        );
      },
    },
    configureServer(server) {
      if (!server.config.plugins.some((p) => p.name === "comparador-local"))
        server.middlewares.use(serve);
    },
    configurePreviewServer(server) {
      server.middlewares.use(serve);
    },
    generateBundle: {
      order: "post",
      handler(_, bundle) {
        const index = bundle["index.html"];
        if (index?.type !== "asset") throw new Error("index.html ausente no build");
        const html = String(index.source);
        index.source = entryHtml(html);
        const emit = (fileName: string, source: string) =>
          this.emitFile({ type: "asset", fileName, source });
        emit("app.html", appHtml(html));
        for (const shell of shells) emit(shell.path.slice(1) + ".html", shellHtml(html, shell));
        for (const [path, source] of routes) emit(path.slice(1) + ".html", source);
        emit("404.html", missing);
        emit("sitemap.xml", sitemap);
      },
    },
  };
}
