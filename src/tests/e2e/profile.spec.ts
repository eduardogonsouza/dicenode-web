import { expect, test, type Page } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const EVERYONE = {
  about: "members",
  play: "members",
  discord: "members",
  stats: "members",
  campaigns: "members",
  showcase: "members",
};

const own = {
  userId: profile.id,
  displayName: profile.displayName,
  relation: "self",
  avatarUrl: null,
  coverUrl: null,
  bio: "Mestro terror desde 2016.",
  likes: [],
  agents: [],
  editable: {
    avatarAssetId: null,
    coverAssetId: null,
    showcaseCharacterIds: [],
    visibility: EVERYONE,
  },
};

async function openProfile(page: Page, path: string) {
  let details: Record<string, unknown> = own;
  let refuse = false;
  await storeSession(page, tokens("profile"));
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /characters": ok({ characters: [] }),
    "GET /profile/details": () => ({ status: 200, body: details }),
    "GET /users/user-2/profile": ok({
      ...own,
      userId: "user-2",
      displayName: "Joana",
      relation: "member",
      editable: undefined,
    }),
    "PUT /profile/details/about": ({ body }) => {
      if (refuse) {
        return { status: 500, body: { error: { code: "internal_error", message: "falhou" } } };
      }
      details = { ...details, ...(body as object) };
      return { status: 200, body: details };
    },
  });
  await page.goto(path);
  return { calls, fail: (value: boolean) => (refuse = value) };
}

test("editar no lugar salva a seção, volta à leitura e guarda o texto quando dá erro", async ({
  page,
}) => {
  const { calls, fail } = await openProfile(page, "/perfil");
  const about = page.getByRole("region", { name: "Sobre mim" });
  await about.getByRole("link", { name: "Editar aqui" }).click();
  const bio = about.getByLabel("Bio");
  await expect(bio).toBeFocused();
  await bio.fill("Mistério lento.");

  fail(true);
  await about.getByRole("button", { name: "Salvar" }).click();
  await expect(about.getByRole("alert")).toBeVisible();
  await expect(bio).toHaveValue("Mistério lento.");

  fail(false);
  await about.getByRole("button", { name: "Salvar" }).click();
  await expect(about.getByRole("textbox")).toHaveCount(0);
  await expect(about).toContainText("Mistério lento.");
  await expect(about.getByRole("link", { name: "Editar aqui" })).toBeFocused();
  expect(calls.filter(({ path }) => path.startsWith("PUT")).at(-1)?.body).toMatchObject({
    bio: "Mistério lento.",
  });
});

test("cancelar descarta, sair com mudança pergunta e só uma seção fica aberta", async ({
  page,
}) => {
  await openProfile(page, "/perfil/editar");
  await expect(page).toHaveURL(/\/perfil\?editar=identidade$/);
  await expect(page.getByLabel("Nome", { exact: true })).toHaveValue("Mestre");

  const about = page.getByRole("region", { name: "Sobre mim" });
  await about.getByRole("link", { name: "Editar aqui" }).click();
  await expect(page.getByLabel("Nome", { exact: true })).toHaveCount(0);
  await about.getByLabel("Bio").fill("Rascunho");

  await page.getByRole("region", { name: "Como eu jogo" }).getByRole("link").click();
  const question = page.getByRole("alertdialog", { name: "Sair sem salvar?" });
  await question.getByRole("button", { name: "Continuar editando" }).click();
  await expect(about.getByLabel("Bio")).toHaveValue("Rascunho");

  await about.getByRole("button", { name: "Cancelar" }).click();
  await expect(question).toHaveCount(0);
  await expect(about).toContainText("Mestro terror desde 2016.");
});

test("no perfil de outra pessoa não há o que editar", async ({ page }) => {
  await openProfile(page, "/perfil/user-2?editar=sobre");
  await expect(page.getByRole("heading", { level: 1, name: "Joana" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Editar aqui" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Salvar" })).toHaveCount(0);
});
