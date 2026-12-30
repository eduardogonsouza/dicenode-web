import { expect, test } from "@playwright/test";
import { articles, systems, pathFor, host } from "../../publicContent/guides";

test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 740 } });
test("entrada e guias entregam conteúdo e navegação sem JavaScript", async ({ page, request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).not.toContain("importar-ficha-cris");
  for (const path of ["/guest", "/sobre", "/termos", "/privacidade", "/creditos"])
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
  for (const entry of [...articles, ...systems]) {
    const path = pathFor(entry);
    expect(links).toContain(path);
    expect(sitemap).toContain(host + path + "<");
    expect((await page.goto(path))?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveText(entry.title);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", host + path);
    const schemas = await page.locator('script[type="application/ld+json"]').allInnerTexts();
    expect(schemas.map((text) => JSON.parse(text)["@type"])).toEqual([
      "edition" in entry ? "CollectionPage" : "Article",
      "BreadcrumbList",
    ]);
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
