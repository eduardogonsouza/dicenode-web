import { expect, test } from "@playwright/test";
import { guides, system, pathFor } from "../../publicContent/guides";

test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 740 } });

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
