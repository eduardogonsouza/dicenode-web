import { expect, test, type Page } from "@playwright/test";
import { freeCharacter, freeCharacterApi } from "./blockSheets";
import { mockApi, ok, storeSession, tokens } from "./support";

interface Thrown {
  sides: number;
  count: number;
  mode?: string;
  modifier?: number;
  riskDice?: number;
  pushedFrom?: string;
  label?: string;
}

const bookSick = {
  id: "condition-doente",
  kind: "condition",
  slug: "doente",
  name: "Doente",
  source: "DiceNode",
  ownerId: null,
  campaignId: null,
  data: { duration: "Até ter um dia de cama", description: "Febre e tremor." },
};

const entryOf = (kind: string, name: string, data: object) => ({
  ...bookSick,
  id: name,
  slug: name.toLowerCase(),
  name,
  kind,
  data,
});
const guideBook = [
  entryOf("class", "Vigia", { skill: "atencao", features: [{ name: "Primeiro turno", text: "" }] }),
  entryOf("background", "Pedreiro", {
    skills: ["vigor", "conserto"],
    items: "Marreta pequena e trena",
  }),
  entryOf("feat", "Sorte", { description: "Peça outro ferimento." }),
];

const survivor = () =>
  freeCharacter({
    system: "sobrevivencia-zumbi",
    campaignId: "z1",
    data: {
      v: 1,
      bars: [
        { id: "vida", name: "Vida", max: 5 },
        { id: "tensao", name: "Tensão", max: 7 },
      ],
      vitals: { vida: 5, tensao: 2 },
      attributes: { forca: 2 },
      supplies: [{ id: "agua", name: "Água", level: 3 }],
    },
  });

async function openSurvivor(page: Page, faces: (thrown: Thrown) => number[], refusePush = false) {
  const rules: Record<string, string> = {};
  const campaign = {
    id: "z1",
    name: "Depois do Apagão",
    description: null,
    system: "sobrevivencia-zumbi",
    resource: null,
    rules,
    deletedAt: null,
    tabletopId: null,
    tabletopUpdatedAt: null,
    role: "master",
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
  };
  const record = survivor();
  const asked: Thrown[] = [];
  const rolls: object[] = [];
  const created: { name: string; data: Record<string, unknown> }[] = [];
  await storeSession(page, tokens("zumbi"));
  await mockApi(page, {
    "GET /campaigns": () => ({
      status: 200,
      body: { campaigns: [{ ...campaign, rules: { ...rules } }] },
    }),
    "GET /catalog?campaignId=z1": ok({ entries: [bookSick, ...guideBook] }),
    ...freeCharacterApi(record),
    "GET /catalog?system=sobrevivencia-zumbi": ok({ entries: [bookSick, ...guideBook] }),
    "POST /characters": ({ body }) => {
      created.push(body as (typeof created)[number]);
      return { status: 201, body: record };
    },
    [`POST /characters/${record.id}/rolls`]: ({ body }) => {
      const thrown = body as Thrown;
      asked.push(thrown);
      if (refusePush && thrown.pushedFrom) {
        return { status: 409, body: { error: { code: "conflict", message: "" } } };
      }
      const values = faces(thrown);
      const face = { "count-sixes": 6, "count-ones": 1 }[thrown.mode ?? ""];
      const roll = {
        id: `roll-${asked.length}`,
        characterId: record.id,
        characterName: record.name,
        campaignId: null,
        createdAt: "2026-12-15T10:00:00Z",
        label: null,
        modifier: 0,
        ...thrown,
        mode: thrown.mode ?? "sum",
        rolls: values,
        total: face
          ? values.filter((value) => value === face).length
          : values.reduce((sum, value) => sum + value, thrown.modifier ?? 0),
      };
      rolls.unshift(roll);
      return { status: 200, body: roll };
    },
  });
  await page.goto(`/fichas/${record.id}`);
  return { record, asked, created, rules };
}

const firstTest = ({ pushedFrom, mode, count }: Thrown) => {
  if (mode === "count-ones") return [1, 4, 1];
  if (mode === "count-sixes") return pushedFrom ? [6, 6, 3, 1, 2] : [6, 2, 3, 1];
  return Array<number>(count).fill(3);
};

test(`joga com a ficha de sobrevivência no celular`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { record, asked, rules } = await openSurvivor(page, firstTest);
  const openPart = async (name: string) => {
    await page.getByRole("button", { name, exact: true }).click();
  };
  const tension = page.getByLabel("Tensão atual");
  await expect(tension).toHaveValue("2");

  await page.getByRole("button", { name: "Briga", exact: true }).click();
  const panel = page.getByRole("group", { name: "Teste de Briga" });
  await expect(panel).toContainText("2 dados e mais 2 de Tensão");
  await panel.getByRole("button", { name: "Rolar" }).click();
  const dock = page.locator("[data-attack-dock]");
  await expect(dock).toContainText("acerto");
  await expect(dock.getByText("Tensão", { exact: true })).toBeVisible();
  await expect(dock.locator("[data-risk]")).toHaveCount(2);
  expect(asked[0]).toMatchObject({ count: 4, riskDice: 2, mode: "count-sixes" });

  await dock.getByRole("button", { name: "Forçar" }).dblclick();
  await expect(dock).toContainText("acertos");
  await expect(dock.getByRole("button", { name: "Forçar" })).toHaveCount(0);
  await expect(tension).toHaveValue("3");
  expect(asked.filter(({ pushedFrom }) => pushedFrom)).toEqual([
    expect.objectContaining({ count: 5, riskDice: 3, pushedFrom: "roll-1" }),
  ]);

  await dock.getByRole("button", { name: "Ver o que acontece" }).click();
  await expect(dock).toContainText("Barulho");
  await expect(tension).toHaveValue("2");
  expect(asked.at(-1)).toMatchObject({ sides: 6, count: 1, modifier: 1 });
  await page.getByRole("button", { name: "Fechar a rolagem" }).click();

  await openPart("Itens");
  await page.getByRole("button", { name: "Usar Água" }).click();
  await expect(page.getByLabel("Água, nível")).toHaveValue("1");
  await expect(dock).toContainText("gastos");
  await page.getByRole("button", { name: "Fechar a rolagem" }).click();

  await openPart("Laços");
  await page.getByRole("button", { name: "Criar laço" }).click();
  await page.getByRole("textbox", { name: "Nome", exact: true }).fill("Helena");
  await page.getByRole("button", { name: "Salvar" }).click();
  await page.getByRole("button", { name: "Buscar apoio de Helena" }).click();
  await expect(page.getByRole("button", { name: "Usado nesta sessão" })).toBeDisabled();
  await expect.poll(() => record.data.vitals.tensao).toBe(1);

  await openPart("Combate");
  await page.getByRole("button", { name: "Pôr condição" }).click();
  await page.getByLabel("Condição", { exact: true }).fill("doente");
  await page.getByRole("button", { name: "Salvar" }).click();
  await page.getByLabel("Ler doente").click();
  await expect(page.getByText("Febre e tremor.")).toBeVisible();
  await openPart("Perícias");
  await page.getByRole("button", { name: "Briga", exact: true }).click();
  await expect(panel).toContainText("doente: um dado a menos");
  await expect(panel).toContainText("1 dado e mais 1 de Tensão");
  await panel.getByRole("button", { name: "Rolar" }).click();
  await expect
    .poll(() => asked.at(-1))
    .toMatchObject({
      count: 2,
      riskDice: 1,
      label: "Briga · doente: um dado a menos",
    });
  await page.getByRole("button", { name: "Fechar a rolagem" }).click();
  await page.getByRole("button", { name: "Briga", exact: true }).click();
  await panel.getByRole("button", { name: "Ignorar doente nesta rolagem" }).click();
  await expect(panel).toContainText("2 dados e mais 1 de Tensão");
  await panel.getByRole("button", { name: "Rolar" }).click();
  await expect.poll(() => asked.at(-1)).toMatchObject({ count: 3, label: "Briga" });
  await page.getByRole("button", { name: "Fechar a rolagem" }).click();

  await openPart("Perícias");
  await page.getByRole("button", { name: "Mais ações" }).first().click();
  await page.getByRole("menuitem", { name: "Trocar os nomes" }).click();
  await page.getByRole("textbox", { name: "Tensão" }).fill("Medo");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByLabel("Medo atual")).toHaveValue("1");
  await expect(page.getByLabel("Tensão atual")).toHaveCount(0);
  await expect.poll(() => record.data.bars?.[1]?.name).toBe("Medo");

  rules.insistir = "fica";
  await page.reload();
  await page.getByRole("button", { name: "Briga", exact: true }).click();
  await panel.getByRole("button", { name: "Rolar" }).click();
  await expect(dock).toContainText("Medo não sobe");
  await dock.getByRole("button", { name: "Forçar" }).click();
  await expect(page.getByLabel("Medo atual")).toHaveValue("1");
  await expect.poll(() => asked.at(-1)).toMatchObject({ riskDice: 1 });
  await page.getByRole("button", { name: "Fechar a rolagem" }).click();

  const wider = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(wider).toBeLessThanOrEqual(0);
});

async function walkGuide(page: Page) {
  await page.goto("/fichas/nova?sistema=sobrevivencia-zumbi");
  const footer = page.locator("main footer");
  const goOn = (step: string) => footer.getByRole("button", { name: step, exact: true }).click();
  const raise = async (name: string, times: number) => {
    const plus = page.getByRole("button", { name: `Subir ${name}`, exact: true });
    for (let time = 0; time < times; time += 1) await plus.click();
    return plus;
  };
  await page.getByRole("button", { name: /^Vigia/ }).click();
  await page.getByRole("button", { name: /^Pedreiro/ }).click();
  await goOn("Atributos");
  await expect(await raise("Raciocínio", 3)).toBeDisabled();
  await expect(await raise("Força", 2)).toBeDisabled();
  await raise("Empatia", 1);
  await goOn("Perícias");
  for (const name of ["Atenção", "Vigor", "Conserto"]) await raise(name, 3);
  await expect(await raise("Briga", 1)).toBeDisabled();
  await goOn("Talento");
  await page.getByRole("button", { name: /^Sorte/ }).click();
  await goOn("Laços");
  await expect(footer).toContainText("Crie um laço, agora ou depois na ficha");
  await goOn("Suprimentos");
  await goOn("Quem é");
  await page.getByLabel("Nome do agente").fill("Rita");

  const stage = page.getByRole("navigation", { name: "Etapas da ficha" });
  const visit = (step: string) => stage.getByRole("button", { name: step }).click();
  await visit("Arquétipo");
  await page.getByRole("button", { name: /^Jovem/ }).click();
  await visit("Atributos");
  await raise("Empatia", 1);
  await visit("Perícias");
  await expect(footer).toContainText("2 pontos a mais nas perícias");
  const lower = (name: string) => page.getByRole("button", { name: `Baixar ${name}`, exact: true });
  await lower("Vigor").click();
  await lower("Briga").click();
  await visit("Quem é");
  await footer.getByRole("button", { name: "Criar agente" }).dblclick();
}

test(`o guia cria a ficha, e talento, equipamento e arma entram nela no celular`, async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { record, created } = await openSurvivor(page, firstTest);
  await walkGuide(page);
  await expect(page).toHaveURL(new RegExp(`/fichas/${record.id}`));
  expect(created).toHaveLength(1);
  expect(created[0]).toMatchObject({
    name: "Rita",
    data: {
      archetype: "vigia",
      vitals: { vida: 7 },
      attributes: { forca: 4, raciocinio: 5, empatia: 4 },
      skills: { atencao: 3, vigor: 2, conserto: 3, briga: 0 },
      gear: [{ name: "Marreta pequena e trena" }],
    },
  });
  const openPart = async (name: string) => {
    await page.getByRole("button", { name, exact: true }).click();
  };
  const saved = (key: string) => record.data[key] as Record<string, unknown>[] | undefined;

  const talents = page.getByRole("region", { name: "Talentos", exact: true });
  await expect(talents).toContainText("Nenhum talento ainda.");
  await talents.getByRole("button", { name: "Criar talento" }).click();
  await talents.getByLabel("Nome").fill("Sono leve");
  await talents.getByLabel("O que faz").fill("Acorda com qualquer barulho.");
  await talents.getByRole("button", { name: "Salvar" }).click();
  await talents.getByLabel("Ler Sono leve").click();
  await expect(talents.getByText("Acorda com qualquer barulho.")).toBeVisible();
  await expect.poll(() => saved("talents")?.[0]?.name).toBe("Sono leve");
  expect(record.data.v).toBe(2);

  await talents.getByRole("button", { name: "Mais ações de Sono leve" }).click();
  await page.getByRole("menuitem", { name: "Editar" }).click();
  await talents.getByLabel("Nome").fill("Sono de gato");
  await talents.getByRole("button", { name: "Salvar" }).click();
  await talents.getByRole("button", { name: "Mais ações de Sono de gato" }).click();
  await page.getByRole("menuitem", { name: "Remover" }).click();
  await expect(talents).toContainText("Nenhum talento ainda.");
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(talents.getByRole("article", { name: "Sono de gato" })).toBeVisible();

  await openPart("Itens");
  const gear = page.getByRole("region", { name: "Equipamento", exact: true });
  await expect(gear).toContainText("Nenhum equipamento ainda.");
  await gear.getByRole("button", { name: "Criar equipamento" }).click();
  await gear.getByLabel("Nome").fill("Lanterna");
  await gear.getByLabel("Ajuda em").selectOption({ label: "Atenção" });
  await gear.getByRole("textbox", { name: "Bônus" }).fill("1");
  await gear.getByRole("button", { name: "Salvar" }).click();
  await expect(gear.getByRole("article", { name: "Lanterna" })).toContainText("Atenção · bônus +1");
  await gear.getByLabel("Lanterna, quantidade").fill("3");
  await expect.poll(() => saved("gear")?.[0]?.quantity).toBe(3);

  await openPart("Combate");
  const weapons = page.getByRole("region", { name: "Armas", exact: true });
  await weapons.getByRole("button", { name: "Criar arma" }).click();
  await weapons.getByLabel("Nome").fill("Espingarda");
  await weapons.getByLabel("Alcance").fill("Curto");
  await weapons.getByLabel("Descrição").fill("Barulhenta.");
  await weapons.getByRole("button", { name: "Salvar" }).click();
  const shotgun = weapons.getByRole("article", { name: "Espingarda" });
  await expect(shotgun).toContainText("alcance curto");
  await shotgun.getByLabel("Ler Espingarda").click();
  await expect(shotgun.getByText("Barulhenta.")).toBeVisible();

  await expect.poll(() => saved("weapons")?.[0]?.text).toBe("Barulhenta.");
  const wider = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(wider).toBeLessThanOrEqual(0);

  await page.emulateMedia({ media: "print" });
  for (const title of ["Talentos", "Equipamento"]) {
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  }
  await expect(page.getByRole("row", { name: /Espingarda.*Curto/ })).toBeVisible();
});

test("ficha que ganhou uma versão mais nova em outro lugar fica travada", async ({ page }) => {
  const { record } = await openSurvivor(page, firstTest);
  const skill = page.getByRole("button", { name: "Briga", exact: true });
  await expect(skill).toBeEnabled();
  record.data = { ...record.data, v: 99, novidade: ["guardar"] };
  record.revision += 1;
  await expect(page.getByRole("button", { name: "Criar arma" })).toBeDisabled({ timeout: 15_000 });
  expect(record.data.novidade).toEqual(["guardar"]);
});
