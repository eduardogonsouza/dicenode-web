import { readFileSync } from "node:fs";
import type { Plugin, Connect } from "vite";
import { articles, systems, pages, pathFor, host } from "./src/publicContent/guides";
import { heading, title, description, notice, questions, guides } from "./src/publicContent/entry";
const url = "https://dicenode.app/";
const schema = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": url + "#site", name: "DiceNode", url, inLanguage: "pt-BR" },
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
      featureList: guides.map(([, name]) => name),
    },
  ],
};
export function entryHtml(html: string) {
  const content = `<main class="public-intro"><h1>${heading}</h1><p>${description}</p>
 <nav aria-label="Começar"><a href="/guest">Abrir mesa sem conta</a> <a href="/auth/cadastro">Criar conta</a></nav>
 ${guides.map(([id, name, text]) => `<section id="${id}"><h2>${name}</h2><p>${text}</p></section>`).join("")}
 <nav aria-label="Sistemas">${systems.map((item) => `<a href="${pathFor(item)}">${item.title} · ${item.edition}</a>`).join("")}</nav>
 <nav id="guias" aria-label="Mais guias">${articles

   .map((item) => `<a href="${pathFor(item)}">${item.title}</a>`)
   .join("")}</nav>
 <h2 id="duvidas">Dúvidas sobre a mesa virtual</h2>${questions.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}
 <p>${notice}</p></main>`;
  const head = `<noscript><link rel="stylesheet" href="/reading.css"></noscript>
 <style>@media screen and (scripting:enabled){html{background:#080808}.public-intro{display:none}}</style>
 <title>${title}</title>
 <link rel="canonical" href="${url}">
 <meta property="og:locale" content="pt_BR">
 <meta name="twitter:title" content="${title}">
 <meta name="twitter:description" content="${description}">
 <meta name="twitter:image" content="${url}og-image.png">
 <script type="application/ld+json">${JSON.stringify(schema)}</script>`;
  return html
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, (block) =>
      /"@type"\s*:\s*"WebSite"/.test(block) ? "" : block,
    )
    .replace("<title>DiceNode</title>", head)
    .replace(
      /(<meta\s+(?:name="description"|property="og:description")\s+content=")[^"]*/g,
      "$1" + description,
    )
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*/, "$1" + title)
    .replace('<div id="root"></div>', '<div id="root">' + content + "</div>");
}

const escape = (value: string) =>
  value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
export function guidePage(article: (typeof pages)[number]) {
  const collection = "edition" in article;
  const system = collection ? article : systems.find((item) => item.slug === article.system);
  const related = articles.filter(
    (item) => item !== article && (!item.system || !system || item.system === system.slug),
  );
  const url = host + pathFor(article);
  const title = article.title + " | DiceNode";
  const schema = {
    "@context": "https://schema.org",
    "@type": collection ? "CollectionPage" : "Article",
    headline: article.title,
    inLanguage: "pt-BR",
    url,
    mainEntityOfPage: url,
    description: article.intro,
    isPartOf: { "@type": "WebSite", name: "DiceNode", url: host + "/" },
  };
  return `<!doctype html>
<html lang="pt-BR"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${escape(article.intro)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${escape(article.intro)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${host}/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="/reading.css">
<script type="application/ld+json">${JSON.stringify(schema)}</script>
</head><body>
<header><a href="/"><img src="/favicon.svg" width="26" height="26" alt="">DiceNode</a><a href="/#guias">Todos os guias</a></header>
<main><article>${collection ? `<p>${system!.edition}</p>` : system ? `<a href="${pathFor(system)}">${system!.title} · ${system.edition}</a>` : ""}<h1>${article.title}</h1><p class="intro">${article.intro}</p>
${
  collection
    ? ""
    : `<ol>${article.steps.map(([heading, body]) => `<li><h2>${heading}</h2><p>${body}</p></li>`).join("")}</ol>
<p class="tip">${article.tip}</p>
<a class="primary" href="${article.action[1]}">${article.action[0]}</a>`
}

</article><nav><h2>${collection ? "Guias para a sessão" : "Outros guias"}</h2>${related.map((item) => `<a href="${pathFor(item)}">${item.title}</a>`).join("")}</nav>
${collection ? `<a class="primary" href="/#entrar">Entrar para criar ou importar uma ficha</a>` : ""}
${system?.notice ? `<p><small>${system.notice}</small></p>` : ""}
</main></body></html>`;
}

const missing =
  '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Guia não encontrado | DiceNode</title><link rel="stylesheet" href="/reading.css"><main><h1>Guia não encontrado</h1><a href="/#guias">Ver guias disponíveis</a></main></html>';
const routes = new Map(pages.map((page) => [pathFor(page), guidePage(page)]));
const sitemap = readFileSync("public/sitemap.xml", "utf8").replace(
  "</urlset>",
  Array.from(routes.keys(), (path) => "<url><loc>" + host + path + "</loc></url>").join("\n") +
    "</urlset>",
);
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
            : entryHtml(html);
        }
        return entryHtml(html).replace(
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
    generateBundle() {
      for (const [path, source] of routes)
        this.emitFile({ type: "asset", fileName: path.slice(1) + ".html", source });
      this.emitFile({ type: "asset", fileName: "404.html", source: missing });
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemap });
    },
  };
}
