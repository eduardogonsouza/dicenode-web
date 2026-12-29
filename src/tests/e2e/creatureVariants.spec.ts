import { expect, test } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";
import { pngOf } from "./table";

const stamps = { createdAt: profile.createdAt, updatedAt: profile.updatedAt };

const drawing = (color: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="${color}"/></svg>`,
  )}`;

const images: Record<string, string> = {
  "aaaa0001-1111-4111-8111-111111111111": drawing("#803030"),
  "aaaa0002-1111-4111-8111-111111111111": drawing("#308050"),
  "aaaa0003-1111-4111-8111-111111111111": drawing("#304080"),
};

const framing = { x: 0, y: 0, zoom: 1 };

const watcher = {
  id: "k1",
  name: "Vigia",
  system: "ordem-paranormal",
  imageAssetId: null,
  data: {
    libraryItemId: "tk1",
    vd: 40,
    pv: 45,
    defesa: 17,
    deslocamento: 9,
    forca: 2,
    agilidade: 3,
    acoes: "Garra +5 (1d8+3)",
    tokenVariants: [
      { id: "v1", assetId: "aaaa0001-1111-4111-8111-111111111111", framing },
      { id: "v2", assetId: "aaaa0002-1111-4111-8111-111111111111", framing },
    ],
  },
  notes: null,
  ...stamps,
};

test("a criatura mostra as variantes sem entrar em Editar, e dá para escolher e pôr outra", async ({
  page,
}) => {
  await storeSession(page, tokens("variants"));
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /characters": ok({ characters: [] }),
    "GET /catalog": ok({ entries: [] }),
    "GET /library/objects": ok({ items: [] }),
    "GET /library/tokens": ok({
      items: [
        {
          id: "tk1",
          name: "Vigia",
          imageAssetId: "aaaa0001-1111-4111-8111-111111111111",
          defaultSize: 50,
          rotation: 0,
          color: "#6b4fa0",
          frame: "circle",
          opacity: 1,
          mirrorX: false,
          mirrorY: false,
          showLabel: true,
          ...stamps,
        },
      ],
    }),
    "GET /bestiary": ok({ creatures: [watcher] }),
    "PATCH /bestiary/k1": ({ body }) => ({
      status: 200,
      body: { ...watcher, ...(body as object) },
    }),
    "POST /assets/upload": ok({
      id: "aaaa0003-1111-4111-8111-111111111111",
      contentType: "image/png",
      sizeBytes: 10,
    }),
    "POST /assets/sign": ({ body }) => ({
      status: 200,
      body: {
        assets: (body as { assetIds: string[] }).assetIds.map((id) => ({
          id,
          contentType: "image/svg+xml",
          sizeBytes: 10,
          url: images[id],
        })),
        expiresInSeconds: 3600,
      },
    }),
  });
  await page.goto("/arquivo/tk1");
  const reading = page.getByRole("article", { name: "Página de Vigia" });
  const variants = reading.getByRole("region", { name: "Variantes do token" });
  const tile = (number: number) =>
    variants.getByRole("button", { name: `Variante ${number}`, exact: true });

  await expect(tile(1)).toHaveAttribute("aria-pressed", "true");
  await tile(2).click();
  await expect(tile(2)).toHaveAttribute("aria-pressed", "true");
  await expect(reading.locator("[data-size=page] img")).toHaveAttribute(
    "src",
    images["aaaa0002-1111-4111-8111-111111111111"]!,
  );

  const chooser = page.waitForEvent("filechooser");
  await variants.getByRole("button", { name: "Adicionar variante" }).click();
  await (
    await chooser
  ).setFiles({
    name: "ferido.png",
    mimeType: "image/png",
    buffer: await pngOf(
      page,
      `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#304080"/></svg>`,
      80,
      80,
    ),
  });
  await expect(tile(3)).toHaveAttribute("aria-pressed", "true");
  await expect
    .poll(() => calls.find((call) => call.path === "PATCH /bestiary/k1")?.body)
    .toMatchObject({
      data: {
        tokenVariants: [
          { assetId: "aaaa0001-1111-4111-8111-111111111111" },
          { assetId: "aaaa0002-1111-4111-8111-111111111111" },
          { assetId: "aaaa0003-1111-4111-8111-111111111111" },
        ],
      },
    });
});
