import { expect, test } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const book = { source: "livro", ownerId: null, campaignId: null };
const entries = [
  {
    ...book,
    id: "arquivista",
    slug: "arquivista",
    name: "Arquivista",
    kind: "origin",
    data: { grants: [{ kind: "skill-trained", skill: "investigacao" }] },
  },
  ...["Especialista", "Ocultista"].map((name) => ({
    ...book,
    id: name,
    slug: name.toLowerCase(),
    name,
    kind: "class",
    data: {
      pv: { base: 20 },
      pe: { base: 12 },
      san: { base: 15 },
      skills: { trained: ["artes"], freeBase: 2 },
    },
  })),
];

test("o assistente mantém as ações acima da navegação e as escolhas na prévia", async ({
  page,
}) => {
  await page.setViewportSize({ width: 400, height: 900 });
  await storeSession(page, tokens("wizard"));
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /catalog": ok({ entries }),
  });
  await page.goto("/fichas/nova");
  const next = page.getByRole("button", { name: "Continuar" });
  await expect(next).toBeDisabled();
  await page.getByRole("button", { name: /^Arquivista/ }).click();
  await page.getByRole("button", { name: "Escolher Arquivista" }).click();
  await page.getByRole("tab", { name: "Ocultista" }).click();
  await expect(next).toBeDisabled();
  await page.getByRole("button", { name: "Escolher Ocultista" }).click();
  await page.getByLabel("Agilidade").fill("3");
  await next.click();
  const bar = page.getByRole("navigation", { name: "Principal" });
  await expect(bar).toBeVisible();
  const top = await bar.evaluate((node) => node.getBoundingClientRect().top);
  expect(await next.evaluate((node) => node.getBoundingClientRect().bottom)).toBeLessThanOrEqual(
    top,
  );
  const skill = page.getByRole("button", { name: /^Acrobacia/ });
  await skill.click();
  await page.getByRole("button", { name: "Tirar Acrobacia" }).click();
  await expect(skill).toHaveAttribute("aria-pressed", "false");
  await next.click();
  const create = page.getByRole("button", { name: "Criar a ficha" });
  await expect(create).toBeDisabled();
  const name = "Helena de Albuquerque e Vasconcelos da Costa";
  await page.getByLabel("Nome do agente").fill(name);
  const preview = page.getByRole("region", { name: "Prévia da ficha" });
  await expect(preview).toContainText(name);
  await expect(preview).toContainText("Ocultista · Arquivista");
  await expect(create).toBeEnabled();
  expect(await preview.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
});
