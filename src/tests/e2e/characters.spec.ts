import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens, type MockHandler } from "./support";
import { pngOf } from "./table";

const catalog: unknown = JSON.parse(
  readFileSync(new URL("./fixtures/catalog.json", import.meta.url), "utf8"),
);
const CHARACTER_ID = "f6f6f6f6-0000-4000-8000-000000000001";
const now = "2026-11-08T21:00:00Z";

function record(data: unknown, revision = 1) {
  return {
    id: CHARACTER_ID,
    ownerId: profile.id,
    campaignId: null,
    name: "Agatha Volkova",
    playerName: "Bia",
    system: "ordem-paranormal",
    imageAssetId: null,
    revision,
    data,
    notes: null,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

const agentData = {
  v: 1,
  attributes: { agi: 2, for: 1, int: 1, pre: 2, vig: 2 },
  origin: { id: "militar", label: "Militar" },
  klass: { id: "combatente", label: "Combatente" },
  progression: { nex: 5 },
  skills: { luta: { trained: 5, other: 0 }, pontaria: { trained: 5, other: 0 } },
  vitals: { pv: 22, pe: 4, san: 12, pd: 0 },
  attacks: [{ id: "atk-1", name: "Faca", bonus: 5, damage: "1d4+2 corte", notes: "" }],
};

async function signIn(page: Page, handlers: Record<string, MockHandler>) {
  await storeSession(page, tokens("characters"));
  return mockApi(page, {
    "GET /catalog": ok(catalog),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /characters": ok({ characters: [record(agentData)] }),
    ...handlers,
  });
}

const PORTRAIT_ID = "a1a1a1a1-0000-4000-8000-000000000001";
const PORTRAIT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="#7a2b2b"/></svg>`;

function creating(page: Page, extra: Record<string, MockHandler> = {}) {
  let created: unknown = null;
  return signIn(page, {
    "POST /characters": (request) => {
      const body = request.body as { name: string; data: unknown };
      created = { ...record(body.data, 0), name: body.name, playerName: null };
      return { status: 201, body: created };
    },
    [`GET /characters/${CHARACTER_ID}`]: () => ({ status: 200, body: created }),
    ...extra,
  });
}

async function chooseMilitarCombatente(page: Page) {
  await page.goto("/fichas/nova");
  await page.getByRole("button", { name: /^Militar/ }).click();
  await page.getByRole("button", { name: "Escolher Militar" }).click();
  await page.getByRole("tab", { name: /Combatente/ }).click();
  await page.getByRole("button", { name: "Escolher Combatente" }).click();
  await expect(page.getByRole("region", { name: "Atributos" })).toBeVisible();
}

async function reachAgentStep(page: Page) {
  await chooseMilitarCombatente(page);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByLabel("Nome do agente").fill("Agatha Volkova");
}

test("the wizard builds an agent from the catalog and opens the sheet", async ({ page }) => {
  const calls = await creating(page);
  await chooseMilitarCombatente(page);

  await expect(page.getByText("Sobram 4 pontos. Pode seguir e distribuir depois.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Continuar" })).toBeEnabled();
  for (const attribute of ["Agilidade", "Força", "Vigor", "Presença"]) {
    await page.getByRole("textbox", { name: attribute }).fill("2");
  }
  await expect(page.getByText("0 pontos sobrando")).toBeVisible();
  await page.getByRole("button", { name: "Continuar" }).click();

  await expect(page.getByText("Faltam 4 perícias. Pode escolher depois na ficha.")).toBeVisible();
  const melee = page.getByRole("group", { name: /Luta, Pontaria/ });
  await expect(melee.getByRole("button", { name: "Pontaria AGI" })).toBeDisabled();
  await melee.getByRole("button", { name: "Luta FOR" }).click();
  await page
    .getByRole("group", { name: /Fortitude, Reflexos/ })
    .getByRole("button", { name: "Fortitude VIG" })
    .click();
  const free = page.getByRole("group", { name: /Livres/ });
  await free.getByRole("button", { name: "Investigação INT" }).click();
  await free.getByRole("button", { name: "Percepção PRE" }).click();
  await expect(page.getByText("Pronto", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Continuar" }).click();

  await page.getByLabel("Nome do agente").fill("Agatha Volkova");
  const preview = page.getByRole("region", { name: "Prévia da ficha" });
  await expect(preview).toContainText("22PV");
  await expect(preview).toContainText("4PE");
  await expect(preview).toContainText("12SAN");
  await page.getByRole("button", { name: "Criar a ficha" }).click();

  await expect(page).toHaveURL(`/fichas/${CHARACTER_ID}`);
  await expect(page.getByLabel("Nome do agente")).toHaveValue("Agatha Volkova");
  const post = calls.find((call) => call.path === "POST /characters");
  expect(post?.body).toMatchObject({
    system: "ordem-paranormal",
    imageAssetId: null,
    data: {
      klass: { id: "combatente" },
      origin: { id: "militar" },
      vitals: { pv: 22 },
      skills: { luta: { trained: 5 }, fortitude: { trained: 5 }, percepcao: { trained: 5 } },
    },
  });
});

test("the portrait goes with the new sheet", async ({ page }) => {
  const calls = await creating(page, {
    "POST /assets/upload": ok({ id: PORTRAIT_ID, contentType: "image/webp", sizeBytes: 10 }),
    "POST /assets/sign": ok({
      assets: [
        {
          id: PORTRAIT_ID,
          contentType: "image/webp",
          sizeBytes: 10,
          url: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E",
        },
      ],
      expiresInSeconds: 3600,
    }),
  });
  await reachAgentStep(page);

  await page
    .getByRole("region", { name: "Prévia da ficha" })
    .locator("input[type=file]")
    .setInputFiles({
      name: "agatha.png",
      mimeType: "image/png",
      buffer: await pngOf(page, PORTRAIT_SVG, 120, 120),
    });
  await expect(page.getByRole("button", { name: "Trocar retrato" })).toBeVisible();
  await page.getByRole("button", { name: "Criar a ficha" }).click();

  await expect(page).toHaveURL(`/fichas/${CHARACTER_ID}`);
  const post = calls.find((call) => call.path === "POST /characters");
  expect(post?.body).toMatchObject({ imageAssetId: PORTRAIT_ID });
});

test("spending on the sheet saves with the revision, and a conflict stops the edits", async ({
  page,
}) => {
  let revision = 1;
  const calls = await signIn(page, {
    [`GET /characters/${CHARACTER_ID}`]: ok(record(agentData)),
    [`PUT /characters/${CHARACTER_ID}/data`]: (request) => {
      const body = request.body as { expectedRevision: number; data: unknown };
      if (revision > 1) {
        return { status: 409, body: { error: { code: "conflict", message: "conflict" } } };
      }
      revision += 1;
      return { status: 200, body: record(body.data, body.expectedRevision + 1) };
    },
  });
  await page.goto(`/fichas/${CHARACTER_ID}`);

  const vitals = page.getByRole("region", { name: "Vitais" });
  await expect(vitals.getByLabel(/Pontos de vida: 22 de 22/)).toBeVisible();
  await vitals.getByRole("button", { name: "Tirar 5 de PV" }).click();
  await expect(vitals.getByLabel(/Pontos de vida: 17 de 22/)).toBeVisible();
  await expect
    .poll(() => calls.find((call) => call.path === `PUT /characters/${CHARACTER_ID}/data`)?.body)
    .toMatchObject({ expectedRevision: 1, data: { vitals: { pv: 17 } } });
  await expect(page.getByRole("status").filter({ hasText: "salva" })).toBeVisible();

  await vitals.getByRole("button", { name: "Tirar 1 de PE" }).click();
  await expect(page.getByText(/Alguém salvou esta ficha/)).toBeVisible();
  await expect(vitals.getByRole("button", { name: "Tirar 1 de PE" })).toBeDisabled();
});

test("an attribute rolls on the server, edits behind a button and lands in the history", async ({
  page,
}) => {
  const saved: unknown[] = [];
  const calls = await signIn(page, {
    [`GET /characters/${CHARACTER_ID}`]: ok(record(agentData)),
    [`GET /characters/${CHARACTER_ID}/rolls`]: () => ({ status: 200, body: { rolls: saved } }),
    [`POST /characters/${CHARACTER_ID}/rolls`]: (request) => {
      const body = request.body as { label: string; modifier: number };
      const roll = {
        id: `r${saved.length}`,
        characterId: CHARACTER_ID,
        characterName: "Agatha Volkova",
        campaignId: null,
        label: body.label,
        sides: 20,
        modifier: body.modifier,
        mode: "keep-highest",
        rolls: [17, 4],
        total: 17,
        createdAt: now,
      };
      saved.unshift(roll);
      return { status: 201, body: roll };
    },
  });
  await page.goto(`/fichas/${CHARACTER_ID}`);

  const attributes = page.getByRole("region", { name: "Atributos" });
  await attributes.getByRole("button", { name: /Rolar Agilidade/ }).click();
  await expect(page.getByText("Agilidade", { exact: true }).last()).toBeVisible();
  expect(
    calls.find((call) => call.path === `POST /characters/${CHARACTER_ID}/rolls`)?.body,
  ).toMatchObject({
    sides: 20,
    count: 2,
    mode: "keep-highest",
    label: "Agilidade",
  });

  await attributes.getByRole("button", { name: "Editar" }).click();
  await attributes.getByRole("textbox", { name: "Agilidade" }).fill("3");
  await attributes.getByRole("button", { name: "Pronto" }).click();
  await expect(attributes.getByRole("button", { name: /Rolar Agilidade 3/ })).toBeVisible();

  await page.getByRole("button", { name: /Histórico/ }).click();
  const history = page.getByRole("region", { name: "Histórico de rolagens" });
  await expect(history.getByRole("listitem")).toHaveCount(1);
  await expect(history).toContainText("Agilidade");
  await expect(history.getByRole("button", { name: "Campanha" })).toHaveCount(0);
});

test("every tab adds from the catalog or from scratch", async ({ page }) => {
  await signIn(page, { [`GET /characters/${CHARACTER_ID}`]: ok(record(agentData)) });
  await page.goto(`/fichas/${CHARACTER_ID}`);

  const parts = page.getByRole("tablist", { name: "Partes da ficha" });
  const attacks = page.getByRole("region", { name: "Ataques" });
  await expect(attacks.getByRole("article", { name: "Faca" })).toBeVisible();

  await page.getByRole("button", { name: "Arma do livro" }).click();
  const weapons = page.getByRole("dialog", { name: "Arma do livro" });
  await expect(weapons.getByRole("article", { name: "Katana" })).toContainText("crítico");
  await weapons.getByRole("button", { name: "Pegar Katana" }).click();
  await expect(weapons).toBeHidden();
  await expect(attacks.getByRole("article", { name: "Katana" })).toContainText("Luta");

  await page.getByRole("button", { name: "Criar ataque" }).click();
  const attack = page.getByRole("form", { name: "Criar ataque" });
  await attack.getByLabel("Nome").fill("Soco inglês");
  await attack.getByLabel("Dano", { exact: true }).fill("1d4");
  await attack.getByRole("button", { name: "Salvar" }).click();
  const punch = attacks.getByRole("article", { name: "Soco inglês" });
  await punch.getByRole("button", { name: /^Soco inglês/ }).click();
  await punch.getByRole("button", { name: "Editar" }).click();
  const editing = page.getByRole("form", { name: "Editar ataque" });
  await editing.getByLabel("Crítico", { exact: true }).fill("19");
  await editing.getByLabel("Multiplicador").fill("3");
  await editing.getByRole("button", { name: "Salvar" }).click();
  await expect(punch).toContainText("crítico 19/x3");

  await parts.getByRole("tab", { name: "Rituais" }).click();
  await page.getByRole("button", { name: "Ritual do livro" }).click();
  await page
    .getByRole("dialog", { name: "Ritual do livro" })
    .getByRole("button", { name: "Aprender Luz" })
    .click();
  await page.getByRole("button", { name: "Criar ritual" }).click();
  const ritual = page.getByRole("form", { name: "Criar ritual" });
  await ritual.getByLabel("Nome").fill("Sussurro");
  await ritual
    .getByRole("group", { name: "Elemento" })
    .getByRole("button", { name: "Medo" })
    .click();
  await ritual.getByLabel("Dados", { exact: true }).fill("2d6");
  await ritual
    .getByLabel("Efeito e descrição")
    .getByRole("textbox")
    .fill("Uma voz chama o alvo pelo nome.");
  await ritual.getByRole("button", { name: "Salvar" }).click();
  const known = page.getByRole("list", { name: "Rituais conhecidos" });
  await expect(known.getByRole("article", { name: "Sussurro" })).toBeVisible();
  await expect(known.getByRole("button", { name: "Dados 2d6 de Sussurro" })).toHaveText(
    "Dados 2d6",
  );
  const light = known.getByRole("article", { name: "Luz" });
  await light.getByRole("button", { name: /^Luz/ }).click();
  await expect(light).toContainText("Execução");
  const versions = light.getByRole("list", { name: "Versões do ritual" });
  await expect(versions.getByRole("listitem")).toHaveCount(2);
  await expect(versions.getByRole("listitem").last()).toContainText("Verdadeiro+5 PE");
  await expect(versions.getByRole("listitem").last()).toContainText("A luz é quente");

  await parts.getByRole("tab", { name: "Habilidades" }).click();
  const timeline = page.getByRole("list", { name: "Habilidades por NEX" });
  await expect(timeline).toContainText("Para Bellum");
  await expect(timeline).toContainText("Ataque Especial (2 PE, +5)");
  await expect(timeline).not.toContainText("Aumento de atributo");
  await expect(page.getByText("A trilha abre no NEX 10%")).toBeVisible();
  await expect(page.getByText("Próximo, no NEX 10%: Habilidade de trilha.")).toBeVisible();
  await timeline.getByText("Ataque Especial (2 PE, +5)").click();
  await expect(timeline.getByText(/gasta 2 PE/)).toBeVisible();

  await page.getByRole("button", { name: "Poder do livro" }).click();
  await page
    .getByRole("dialog", { name: "Poder do livro" })
    .getByRole("button", { name: "Escolher Artista Marcial" })
    .click();
  await expect(timeline).toContainText("Artista Marcial");

  await page.getByRole("button", { name: "Criar poder" }).click();
  const power = page.getByRole("form", { name: "Criar poder" });
  await power.getByLabel("Nome").fill("Golpe Sujo");
  const effect = power.getByLabel("O que o poder faz").getByRole("textbox");
  const bold = power.getByRole("button", { name: "Negrito" });
  await expect(bold).toBeVisible();
  await expect(power.getByRole("button", { name: /Alinhar|Cores|aninhar/i })).toHaveCount(0);
  await effect.click();
  await page.keyboard.type("Ataca pelas costas com ");
  await bold.click();
  await page.keyboard.type("força");
  await bold.click();
  await page.keyboard.type(" ao lado de @");
  await expect(power.getByRole("listbox").getByRole("option", { name: /Agatha/ })).toBeVisible();
  await page.keyboard.press("Enter");
  await power.getByRole("button", { name: "Salvar" }).click();
  await timeline.getByText("Golpe Sujo").click();
  await expect(timeline.getByText("Ataca pelas costas com")).toBeVisible();
  await expect(timeline.locator("b", { hasText: "força" })).toBeVisible();
  await expect(timeline.getByRole("link", { name: /^@/ })).toBeVisible();

  await parts.getByRole("tab", { name: "Inventário" }).click();
  const inventory = page.getByRole("region", { name: "Inventário" });
  await expect(inventory.getByRole("article", { name: "Katana" })).toBeVisible();
  await expect(inventory).toContainText("Carga");
  await inventory.getByRole("button", { name: /^Patente/ }).click();
  const rank = page.getByRole("form", { name: "Patente e limites" });
  await expect(rank).toContainText("Recruta");
  await page.keyboard.press("Escape");
  await expect(rank).toBeHidden();

  await page.getByRole("button", { name: "Criar item" }).click();
  const armor = page.getByRole("form", { name: "Criar item" });
  await armor.getByRole("button", { name: "Proteção" }).click();
  await armor.getByLabel("Nome").fill("Colete");
  await armor.getByLabel("Defesa", { exact: true }).fill("2");
  await armor.getByText("Mais detalhes").click();
  await armor.getByRole("button", { name: "Escolher do livro" }).click();
  const book = page.getByRole("dialog", { name: "Melhorias do livro" });
  await expect(book.getByRole("button", { name: "Pôr Certeira mesmo assim" })).toBeVisible();
  await book.getByRole("button", { name: "Pôr Cinética" }).click();
  await expect(book).toBeHidden();
  await expect(armor.getByRole("listitem").filter({ hasText: "Cinética" })).toBeVisible();
  await armor.getByRole("button", { name: "Salvar" }).click();
  await expect(inventory.getByRole("article", { name: "Colete" })).toContainText("Defesa +2");
  const defenses = page.getByRole("region", { name: "Defesas" });
  await expect(defenses.getByRole("definition").first()).toHaveText("16");
  await expect(defenses.getByRole("region", { name: "Resistências" })).toContainText("Dano 2");

  await page.getByRole("button", { name: "Criar item" }).click();
  const weapon = page.getByRole("form", { name: "Criar item" });
  await weapon.getByRole("button", { name: "Arma" }).click();
  await weapon.getByLabel("Nome").fill("Machadinha");
  await weapon.getByRole("button", { name: "Salvar" }).click();
  await expect(inventory.getByRole("article", { name: "Machadinha" })).toBeVisible();
  await parts.getByRole("tab", { name: /Combate/ }).click();
  await expect(attacks.getByRole("article", { name: "Machadinha" })).toBeVisible();
});

test("the catalog finds a power by what it does and keeps filters in the address", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, {});
  await page.goto("/catalogo/poderes");
  const search = page.getByRole("searchbox", { name: "Procurar em poderes" });
  const results = page.getByRole("list", { name: "Poderes" });
  const filters = page.getByRole("region", { name: "Filtros" });

  await search.fill("intelecto");
  await expect(results.getByRole("link", { name: /^Saber é Poder/ }).locator("mark")).toHaveText(
    "Intelecto",
  );
  await expect(results.getByRole("link", { name: /^Artista Marcial/ })).toHaveCount(0);

  await search.fill("");
  await filters.getByRole("button", { name: /^Combatente/ }).click();
  await expect(results.getByRole("link")).toHaveCount(2);
  await expect(page.getByText("2 poderes · Combatente")).toBeVisible();

  await results.getByRole("link", { name: /^Armamento Pesado/ }).click();
  await expect(page).toHaveURL(/classe=combatente/);
  await filters.getByRole("button", { name: /Origem/ }).click();
  await filters.getByRole("button", { name: /^Combatente/ }).click();
  await expect(page.getByRole("article", { name: "Armamento Pesado" })).toBeVisible();

  await filters.getByRole("button", { name: /Origem/ }).click();
  await filters.getByRole("button", { name: "Até…" }).click();
  await expect(results.getByRole("link")).toHaveCount(1);
  await expect(page).toHaveURL(/custo=2/);
  await filters.getByRole("button", { name: "Limpar filtros" }).click();
  await expect(results.getByRole("link")).toHaveCount(4);

  await page.goto("/catalogo/rituais?elemento=energia&custo=abc");
  await expect(page.getByRole("list", { name: "Rituais" }).getByRole("link")).toHaveCount(1);

  await page.setViewportSize({ width: 390, height: 900 });
  await page.getByRole("button", { name: "Filtros · 1" }).click();
  const dialog = page.getByRole("dialog", { name: "Filtros" });
  await expect(dialog.getByRole("button", { name: /^Energia/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await dialog.getByRole("button", { name: "Ver 1 resultado" }).click();
  await expect(dialog).toBeHidden();
});
