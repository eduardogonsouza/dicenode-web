import { expect, test, type Page } from "@playwright/test";
import { freeCharacter, freeCharacterApi } from "./blockSheets";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const campaignOf = (system: string, name = "Vale do Moinho") => ({
  id: "c1",
  name,
  description: null,
  deletedAt: null,
  tabletopId: null,
  tabletopUpdatedAt: null,
  role: "master",
  resource: null,
  system,
  createdAt: profile.createdAt,
  updatedAt: profile.updatedAt,
});

async function open(page: Page, path: string, campaigns: ReturnType<typeof campaignOf>[]) {
  const record = freeCharacter({ name: "Ficha sem nome" });
  const sent: Record<string, unknown>[] = [];
  await storeSession(page, tokens("systems"));
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": () => ({ status: 200, body: { campaigns } }),
    "GET /characters": ok({ characters: [] }),
    "GET /catalog": ok({ entries: [] }),
    "GET /campaigns/c1/homebrew": ok({ entries: [] }),
    "GET /catalog?campaignId=c1": ok({ entries: [] }),
    ...freeCharacterApi(record),
    "POST /campaigns": ({ body }) => {
      const draft = body as { name: string; system: string };
      sent.push(draft);
      campaigns.push(campaignOf(draft.system, draft.name));
      return { status: 201, body: campaigns.at(-1) };
    },
    "POST /characters": ({ body }) => {
      const draft = body as { campaignId: string | null; data: Record<string, unknown> };
      sent.push(draft);
      record.campaignId = draft.campaignId;
      Object.assign(record.data, draft.data);
      return { status: 201, body: record };
    },
  });
  await page.goto(path);
  return sent;
}

test("a ficha criada na campanha Livre não pergunta o sistema", async ({ page }) => {
  const sent = await open(page, "/fichas/nova?campanha=c1", [campaignOf("livre")]);
  await expect(page.getByRole("region", { name: "Barras" })).toContainText("Vida");
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ system: "livre", campaignId: "c1" });
});
