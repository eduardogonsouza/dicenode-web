import { expect, test } from "@playwright/test";
import { guides, system, pathFor, host } from "../../publicContent/guides";
import { storeSession, tokens } from "./support";

test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 740 } });
test("entrada e guias entregam conteúdo e navegação sem JavaScript", async ({ page, request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).not.toContain("importar-ficha-cris");
  for (const path of [
    "/guest",
    "/sobre",
    "/termos",
    "/privacidade",
    "/creditos",
    "/licencas/sobrevivencia-zumbi",
  ])
    expect(sitemap).toContain(host + path + "<");
  await page.goto("/");
  await expect(page.locator("h1")).toContainText("Mesa virtual de RPG");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator('meta[name="description"]')).toHaveCount(1);
  const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').innerText());
  expect(
    schema["@graph"].filter((item: { "@type": string }) => item["@type"] === "WebSite"),
  ).toHaveLength(1);
  const links = await page
    .locator("main a")
    .evaluateAll((nodes) => nodes.map((a) => a.getAttribute("href")));
  for (const entry of [...guides, system]) {
    const path = pathFor(entry);
    expect(links).toContain(path);
    expect(sitemap).toContain(host + path + "<");
    expect((await page.goto(path))?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveText(entry.title);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", host + path);
    const data = JSON.parse(await page.locator('script[type="application/ld+json"]').innerText());
    expect(data["@graph"].map((item: { "@type": string }) => item["@type"])).toEqual([
      "Organization",
      "edition" in entry ? "CollectionPage" : "Article",
      "BreadcrumbList",
    ]);
    const social = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect((await request.get(social!.replace(host, ""))).status()).toBe(200);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  }
  expect((await page.goto("/guias/exemplo-inexistente"))?.status()).toBe(404);
  await expect(page.getByRole("link", { name: "Ver guias disponíveis" })).toHaveAttribute(
    "href",
    "/guias",
  );
});

test("cada endereço do sitemap tem título e canonical próprios", async ({ page, request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const paths = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), (match) =>
    match[1]!.replace(host, ""),
  );
  const titles = new Set<string>();
  for (const path of paths) {
    expect((await page.goto(path))?.status()).toBe(200);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", host + path);
    titles.add(await page.title());
  }
  expect(titles.size).toBe(paths.length);
  await page.goto("/campanhas");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
});

test("toda imagem, vídeo e link das páginas públicas existe", async ({ page, request }) => {
  const seen = new Set<string>();
  for (const path of ["/", "/guias", "/sistemas", "/sobre", ...[...guides, system].map(pathFor)]) {
    await page.goto(path);
    const found = await page.evaluate(() =>
      [...document.querySelectorAll("img, video, source, a")].flatMap((node) =>
        ["src", "poster", "srcset", "href"].flatMap((name) => node.getAttribute(name) ?? []),
      ),
    );
    found.filter((address) => /^\/[a-z]/.test(address)).forEach((address) => seen.add(address));
  }
  const broken = await Promise.all(
    [...seen].map(async (address) => ((await request.get(address)).ok() ? [] : [address])),
  );
  expect(seen.size).toBeGreaterThan(60);
  expect(broken.flat()).toEqual([]);
});

test.describe("com JavaScript", () => {
  test.use({ javaScriptEnabled: true, viewport: { width: 1280, height: 800 } });

  test("quem já entrou não vê a inicial", async ({ page }) => {
    await storeSession(page, tokens("inicial"));
    await page.route("**/src/app/main.tsx*", (route) => route.abort());
    await page.goto("/");
    await expect(page.locator(".estatica")).toBeHidden();
  });

  test("o link de uma seção para nela depois que a abertura cresce", async ({ page }) => {
    await page.goto("/#duvidas");
    await expect(page.locator("html")).toHaveClass(/viva/);
    await expect(
      page.getByRole("heading", { name: "Dúvidas sobre a mesa virtual" }),
    ).toBeInViewport();
  });

  test("os botões de conta abrem o painel com o espaçamento do app", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/viva/);
    await page.getByRole("banner").getByRole("link", { name: "Criar conta" }).click();
    const panel = page.getByRole("dialog", { name: "Criar conta" });
    await expect(panel).toBeVisible();
    await expect(panel).toHaveCSS("padding-top", "24px");
    await expect(page).toHaveURL("/");
  });
});
