import { createHash } from "node:crypto";
import type { Connect, Plugin, Rolldown, ViteDevServer } from "vite";
import { heads } from "./src/publicContent/entry";
import { host } from "./src/publicContent/guides";
import { homeMarkup } from "./src/publicContent/home";
import { pageFooter, pageHeader } from "./src/publicContent/markup";
import { homeImages, readingPages, type ReadingPage } from "./src/publicContent/pages";
import { homeSchema } from "./src/publicContent/schema";
import { shells } from "./src/publicContent/shells";
import { LEGAL_LINKS } from "./src/utils/legal/links";

const READING_ENTRY = "src/publicContent/reading.ts";
const BODY_FONT = /libre-franklin-latin-wght-normal[\w-]*\.woff2$/;
const HIDE_ENTRY =
  'try{if(location.pathname!=="/"||localStorage.getItem("dicenode-session"))document.documentElement.classList.add("dentro")}catch{}';
const NAV = [
  { href: "/#combate", label: "Mesa", section: "" },
  { href: "/sistemas/ordem-paranormal", label: "Fichas", section: "/sistemas" },
  { href: "/#forja", label: "Forja", section: "" },
  { href: "/guias", label: "Guias", section: "/guias" },
  { href: "/sobre", label: "Sobre", section: "/sobre" },
];

interface Assets {
  styles: string[];
  script: string;
  font?: string;
}

const DEV_ASSETS: Assets = {
  styles: ["/src/styles/public.css", "/src/styles/reading.css"],
  script: `/${READING_ENTRY}`,
};

interface PageHead {
  path: string;
  title: string;
  description: string;
  social?: { image: string; alt: string };
}

const escape = (value: string) =>
  value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");

const socialUrl = (image: string) => `${host}/social/${image}.jpg`;

const fontPreload = (font?: string) =>
  font ? `<link rel="preload" href="${font}" as="font" type="font/woff2" crossorigin>` : "";

function fillShell(html: string, page: PageHead, head: string, content: string) {
  const address = host + page.path;
  const summary = escape(page.description);
  const image = page.social ? socialUrl(page.social.image) : `${host}/og-image.png`;
  const alt = page.social
    ? `<meta property="og:image:alt" content="${escape(page.social.alt)}">`
    : "";
  return html
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, "")
    .replace(
      "<title>DiceNode</title>",
      `${head}
 <title>${page.title}</title>
 <link rel="canonical" href="${address}">
 <meta property="og:locale" content="pt_BR">${alt}
 <meta name="twitter:title" content="${page.title}">
 <meta name="twitter:description" content="${summary}">
 <meta name="twitter:image" content="${image}">`,
    )
    .replace(
      /(<meta\s+(?:name="description"|property="og:description")\s+content=")[^"]*/g,
      "$1" + summary,
    )
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*/, "$1" + page.title)
    .replace(/(<meta\s+property="og:url"\s+content=")[^"]*/, "$1" + address)
    .replace(/(<meta\s+property="og:image"\s+content=")[^"]*/, "$1" + image)
    .replace('<div id="root"></div>', () => `<div id="root">${content}</div>`);
}

const entryHtml = (html: string, accounts: boolean, font?: string) =>
  fillShell(
    html,
    {
      path: "/",
      title: heads[""].seoTitle,
      description: heads[""].description,
      social: { image: "inicial", alt: "Mesa do DiceNode com mapa, tokens e névoa de guerra" },
    },
    `<script>${HIDE_ENTRY}</script>
 <style>.dentro .estatica{display:none}</style>${fontPreload(font)}
 <script type="application/ld+json">${JSON.stringify(homeSchema)}</script>`,
    `<div class="publica estatica">${homeMarkup(accounts)}</div>`,
  );

const SHELL_STYLE =
  "<style>.public-intro{max-width:720px;margin:0 auto;padding:48px 16px}.public-intro h1{font-size:36px;font-weight:800;line-height:1.1;margin-bottom:16px}.public-intro a{display:block;padding:10px 0}@media screen and (scripting:enabled){html{background:#080808}.public-intro{display:none}}</style>";

const shellHtml = (html: string, shell: PageHead & { heading: string }) =>
  fillShell(
    html,
    shell,
    SHELL_STYLE,
    `<main class="public-intro publica"><h1>${shell.heading}</h1><p>${shell.description}</p>
 <nav aria-label="Mais páginas"><a href="/">Página inicial</a><a href="/guias">Guias</a>${LEGAL_LINKS.map(({ to, label }) => `<a href="${to}">${label}</a>`).join("")}</nav></main>`,
  );

const appHtml = (html: string) =>
  html.replace(
    "<title>DiceNode</title>",
    '<meta name="robots" content="noindex"><title>DiceNode</title>',
  );

function htmlFor(html: string, path: string, accounts: boolean) {
  if (path === "/" || path === "/index.html") return entryHtml(html, accounts);
  const shell = shells.find((item) => item.path === path);
  return shell ? shellHtml(html, shell) : appHtml(html);
}

const navFor = (path: string) =>
  NAV.map(({ href, label, section }) => ({
    href,
    label,
    current: section !== "" && path.startsWith(section),
  }));

const documentHtml = (
  path: string,
  head: string,
  body: string,
  assets: Assets,
  accounts: boolean,
) =>
  `<!doctype html>
<html lang="pt-BR"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#080808">
${head}
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml" sizes="any">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
${fontPreload(assets.font)}
${assets.styles.map((href) => `<link rel="stylesheet" href="${href}">`).join("\n")}
<script type="module" src="${assets.script}"></script>
</head><body class="publica">
${pageHeader("Páginas", navFor(path), accounts)}
<main><div class="folha">${body}</div></main>
${pageFooter()}
</body></html>`;

function readingHtml(page: ReadingPage, assets: Assets, accounts: boolean) {
  const address = host + page.path;
  const summary = escape(page.description);
  const image = socialUrl(page.social.image);
  return documentHtml(
    page.path,
    `<title>${page.title}</title>
<meta name="description" content="${summary}">
<link rel="canonical" href="${address}">
<meta property="og:type" content="${page.type}">
<meta property="og:site_name" content="DiceNode">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${page.title}">
<meta property="og:description" content="${summary}">
<meta property="og:url" content="${address}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${escape(page.social.alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${page.title}">
<meta name="twitter:description" content="${summary}">
<meta name="twitter:image" content="${image}">
<script type="application/ld+json">${JSON.stringify(page.schema)}</script>`,
    page.body,
    assets,
    accounts,
  );
}

const missingHtml = (assets: Assets, accounts: boolean) =>
  documentHtml(
    "",
    '<meta name="robots" content="noindex"><title>Página não encontrada | DiceNode</title>',
    '<nav class="trilha" aria-label="Você está em"><a href="/">Início</a></nav><header class="capitulo"><h1>Página não encontrada</h1><div><p class="entrada">Este endereço não existe ou mudou de lugar.</p><div class="botoes"><a class="botao principal" href="/guias">Ver guias disponíveis</a><a class="botao" href="/">Voltar ao início</a></div></div></header>',
    assets,
    accounts,
  );

const sitemapEntry = (path: string, updated = "", images: string[] = []) =>
  `<url><loc>${host + path}</loc>${updated ? `<lastmod>${updated}</lastmod>` : ""}${images
    .map((image) => `<image:image><image:loc>${host + image}</image:loc></image:image>`)
    .join("")}</url>`;
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${[
  sitemapEntry("/", readingPages[0]!.updated, homeImages),
  ...readingPages.map((page) => sitemapEntry(page.path, page.updated, page.images)),
  ...shells.map((shell) => sitemapEntry(shell.path)),
].join("\n")}
</urlset>
`;

const serve =
  (accounts: boolean): Connect.NextHandleFunction =>
  (req, res, next) => {
    const path = req.url?.split("?")[0]?.replace(/\/$/, "") ?? "";
    if (path === "/sitemap.xml") {
      res.setHeader("Content-Type", "application/xml");
      res.end(sitemap);
      return;
    }
    const page = readingPages.find((item) => item.path === path);
    if (!page && !/^\/(guias|sistemas)\//.test(path)) return next();
    res.statusCode = page ? 200 : 404;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(page ? readingHtml(page, DEV_ASSETS, accounts) : missingHtml(DEV_ASSETS, accounts));
  };

function builtAssets(bundle: Rolldown.OutputBundle): Assets {
  const entry = Object.values(bundle).find(
    (item) => item.type === "chunk" && item.facadeModuleId?.endsWith(READING_ENTRY),
  );
  if (!entry) throw new Error("entrada das páginas de leitura ausente no build");
  const styles = new Set<string>();
  const collect = (name: string) => {
    const chunk = bundle[name];
    if (chunk?.type !== "chunk") return;
    chunk.imports.forEach(collect);
    chunk.viteMetadata?.importedCss.forEach((css) => styles.add(`/${css}`));
  };
  collect(entry.fileName);
  const font = Object.keys(bundle).find((name) => BODY_FONT.test(name));
  return { styles: [...styles], script: `/${entry.fileName}`, font: font && `/${font}` };
}

function securityPolicy(apiBaseUrl: string) {
  const api = apiBaseUrl && new URL(apiBaseUrl).origin;
  const storage = "https://*.r2.cloudflarestorage.com";
  const entryScript = createHash("sha256").update(HIDE_ENTRY).digest("base64");
  return [
    "default-src 'self'",
    `script-src 'self' 'sha256-${entryScript}' https://www.youtube.com`,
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

const isComparing = ({ config }: ViteDevServer) =>
  config.plugins.some((plugin) => plugin.name === "comparador-local");

export function publicPages(apiBaseUrl: string): Plugin {
  const accounts = apiBaseUrl !== "";
  return {
    name: "dicenode-public-pages",
    config: () => ({
      build: { rolldownOptions: { input: { index: "index.html", reading: READING_ENTRY } } },
    }),
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        if (ctx.server) {
          return isComparing(ctx.server)
            ? html
            : htmlFor(html, ctx.originalUrl?.split(/[?#]/)[0] ?? "/", accounts);
        }
        return html.replace(
          /<meta charset="UTF-8" \/>/i,
          (charset) =>
            `${charset}\n    <meta http-equiv="Content-Security-Policy" content="${securityPolicy(apiBaseUrl)}" />`,
        );
      },
    },
    configureServer(server) {
      if (!isComparing(server)) server.middlewares.use(serve(accounts));
    },
    generateBundle: {
      order: "post",
      handler(_, bundle) {
        const index = bundle["index.html"];
        if (index?.type !== "asset") throw new Error("index.html ausente no build");
        const html = String(index.source);
        const assets = builtAssets(bundle);
        index.source = entryHtml(html, accounts, assets.font);
        const emit = (fileName: string, source: string) =>
          this.emitFile({ type: "asset", fileName, source });
        emit("app.html", appHtml(html));
        for (const shell of shells) emit(shell.path.slice(1) + ".html", shellHtml(html, shell));
        for (const page of readingPages)
          emit(page.path.slice(1) + ".html", readingHtml(page, assets, accounts));
        emit("404.html", missingHtml(assets, accounts));
        emit("sitemap.xml", sitemap);
      },
    },
  };
}
