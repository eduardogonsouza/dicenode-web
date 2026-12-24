import { expect, test, type Page } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const DAY = 86_400_000;
const deletedWith = (daysLeft: number) =>
  new Date(Date.now() - (30 - daysLeft) * DAY - 60_000).toISOString();

function agent(id: string, name: string, daysLeft: number) {
  return {
    id,
    name,
    campaignId: null,
    playerName: "",
    ownerId: profile.id,
    system: "ordem",
    imageAssetId: null,
    revision: 1,
    data: { v: 1 },
    notes: null,
    deletedAt: deletedWith(daysLeft),
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };
}

async function openTrash(page: Page) {
  let trashed = [
    agent("a-tomas", "Tomás Ferraz", 26),
    agent("a-ivo", "Ivo Marques", 4),
    agent("a-helena", "Helena Prado", 3),
  ];
  const all = [...trashed];
  await storeSession(page, tokens("trash"));
  const drop = (id: string) => () => {
    trashed = trashed.filter((item) => item.id !== id);
    return { status: 204 };
  };
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /campaigns?trash=true": ok({ campaigns: [] }),
    "GET /tabletops/trash": ok({ tabletops: [] }),
    "GET /characters": ok({ characters: [] }),
    "GET /characters?trash=true": () => ({ status: 200, body: { characters: trashed } }),
    "POST /characters/a-helena/restore": () => {
      drop("a-helena")();
      return { status: 200, body: { ...all[2], deletedAt: null } };
    },
    "DELETE /characters/a-helena": () => {
      trashed = [...trashed, all[2]!];
      return { status: 204 };
    },
    "DELETE /characters/a-helena?permanent=true": drop("a-helena"),
    "DELETE /characters/a-tomas?permanent=true": drop("a-tomas"),
    "DELETE /characters/a-ivo?permanent=true": () => ({
      status: 500,
      body: { error: { code: "internal_error", message: "falhou" } },
    }),
  });
  await page.goto("/lixeira");
  const rows = page.getByRole("list", { name: "Itens na lixeira" }).getByRole("listitem");
  await expect(rows).toHaveCount(3);
  return { rows, calls };
}

test("o que vence antes vem primeiro, com aviso até 3 dias, e restaurar tem volta", async ({
  page,
}) => {
  const { rows } = await openTrash(page);
  await expect(rows.nth(0)).toContainText("Helena Prado");
  await expect(rows.nth(0)).toContainText("some em 3 dias");
  await expect(rows.nth(0).locator("[data-soon]")).toHaveCount(1);
  await expect(rows.nth(1)).toContainText("Ivo Marques");
  await expect(rows.nth(1).locator("[data-soon]")).toHaveCount(0);
  await expect(rows.nth(2)).toContainText("Tomás Ferraz");

  await rows.nth(0).getByRole("button", { name: "Restaurar" }).click();
  await expect(rows).toHaveCount(2);
  const notice = page.getByRole("status").filter({ hasText: "Helena Prado voltou para Agentes." });
  await notice.getByRole("button", { name: "Desfazer" }).click();
  await expect(rows).toHaveCount(3);
  await expect(notice).toHaveCount(0);
});

test("esvaziar diz o que apaga, espera a confirmação e mantém o item que falhou", async ({
  page,
}) => {
  const { rows, calls } = await openTrash(page);
  await page.getByRole("searchbox").fill("Helena");
  await expect(rows).toHaveCount(1);
  await page.getByRole("button", { name: "Esvaziar" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Excluir 3 itens de vez?" });
  for (const name of ["Helena Prado", "Ivo Marques", "Tomás Ferraz"]) {
    await expect(dialog).toContainText(name);
  }
  await expect(dialog).toContainText("não só o que a busca mostra");
  expect(calls.filter(({ path }) => path.startsWith("DELETE"))).toHaveLength(0);

  await dialog.getByRole("button", { name: "Excluir de vez" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("Ivo Marques");
  await expect(rows.first().getByRole("alert")).toBeVisible();
});
