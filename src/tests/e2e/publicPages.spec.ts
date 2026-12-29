import { expect, test } from "@playwright/test";
import { articles, systems, pathFor, host } from "../../publicContent/guides";

test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 740 } });
test("entrada e guias entregam conteúdo e navegação sem JavaScript", async ({ page, request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).not.toContain("importar-ficha-cris");
  for (const path of ["/guest", "/sobre", "/termos", "/privacidade", "/creditos"])
    expect(sitemap).toContain(host + path + "<");
  await page.goto("/");
  await expect(page.locator("h1")).toContainText("Fichas e mesa virtual");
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
    expect(
      JSON.parse(await page.locator('script[type="application/ld+json"]').innerText())["@type"],
    ).toBe("edition" in entry ? "CollectionPage" : "Article");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  }
  expect((await page.goto("/guias/exemplo-inexistente"))?.status()).toBe(404);
  await expect(page.getByRole("link", { name: "Ver guias disponíveis" })).toHaveAttribute(
    "href",
    "/#guias",
  );
});
