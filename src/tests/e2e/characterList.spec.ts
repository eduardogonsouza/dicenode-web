import { expect, test } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

test("o cartão sem retrato mantém as iniciais na grade e o menu na lista móvel", async ({
  page,
}) => {
  const name = "Helena de Albuquerque e Vasconcelos";
  const agent = {
    id: "11111111-1111-4111-8111-111111111111",
    ownerId: profile.id,
    campaignId: null,
    name,
    playerName: "Rafael de Oliveira",
    system: "ordem",
    imageAssetId: null,
    revision: 1,
    data: {},
    notes: null,
    deletedAt: null,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };
  await storeSession(page, tokens("agents"));
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /characters": ok({ characters: [agent] }),
    "GET /catalog": ok({ entries: [] }),
  });
  await page.goto("/fichas");
  const actions = page.getByRole("group", { name: `Ações de ${name}` });
  await page.getByRole("button", { name: "Grade" }).click();
  const card = page.getByRole("listitem").filter({ has: actions });
  const photo = card.getByText("HV", { exact: true }).locator("..");
  await expect(photo).toHaveCSS("background-image", "none");
  await expect(photo).toHaveCSS("aspect-ratio", "1 / 1");
  await page.setViewportSize({ width: 400, height: 900 });
  await expect(photo).toHaveCSS("width", "72px");
  await expect(photo).toHaveCSS("height", "88px");
  await actions.getByRole("button", { name: "Mais" }).click();
  await page.getByRole("menuitem", { name: "Mandar para a lixeira" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText(name);
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(dialog).toBeHidden();
  await expect(actions.getByRole("link", { name: "Abrir ficha" })).toHaveAttribute(
    "href",
    `/fichas/${agent.id}`,
  );
});
