import { expect, test } from "@playwright/test";
import { guides, host, pathFor, systemPages } from "../../publicContent/guides";
import { OPEN_RULES_CHANGES, OPEN_RULES_CREDIT } from "../../publicContent/openRulesCredit";
import { SURVIVAL_LICENSE_PATH } from "../../utils/legal/links";

test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 740 } });

test("toda imagem, vídeo e link das páginas públicas existe", async ({ page, request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain(`<loc>${host}/sistemas</loc>`);

  await page.goto("/sistemas");
  for (const item of systemPages) {
    const path = pathFor(item);
    expect(sitemap).toContain(`<loc>${host}${path}</loc>`);
    await expect(page.locator(`main a[href="${path}"]`).first()).toBeVisible();
  }

  await page.goto("/sistemas/ordem-paranormal");
  await expect(page).toHaveTitle("Ficha de Ordem Paranormal online, no celular e no PC");
  await expect(page.locator("h1")).toHaveText("Ficha de Ordem Paranormal online");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "Crie sua ficha de Ordem Paranormal online ou importe do C.R.I.S. Role perícias, acompanhe PV, PE e Sanidade e consulte rituais, origens e classes.",
  );
  await expect(page.locator(".entrada")).toHaveText(
    "Crie seu agente ou traga uma ficha pública do C.R.I.S. e use no celular durante a sessão, com vida, esforço e sanidade sempre à mão.",
  );

  await page.goto("/sistemas/fantasia-5e");
  await expect(page.locator("main")).toContainText(OPEN_RULES_CREDIT);
  await expect(page.locator("main")).toContainText(OPEN_RULES_CHANGES);

  await page.goto("/sistemas/sobrevivencia-zumbi");
  await expect(page.locator(`main a[href="${SURVIVAL_LICENSE_PATH}"]`).first()).toBeVisible();

  const seen = new Set<string>();
  for (const path of [
    "/",
    "/guias",
    "/sistemas",
    "/sobre",
    ...[...guides, ...systemPages].map(pathFor),
  ]) {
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
