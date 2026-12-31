import { ok, profile, type MockHandler } from "./support";

interface FreeData {
  bars?: { id: string; name: string; max: number }[];
  numbers?: unknown[];
  vitals: Record<string, number>;
  tempVitals: Record<string, number>;
  conditions: string[];
  [key: string]: unknown;
}

const now = "2026-12-15T10:00:00Z";

export function freeCharacter({
  data,
  ...overrides
}: Record<string, unknown> & { data?: Record<string, unknown> }) {
  return {
    id: "22222222-2222-4222-8222-222222222222",
    ownerId: profile.id,
    campaignId: null as string | null,
    name: "Ficha de teste",
    playerName: "Rafael",
    system: "livre",
    imageAssetId: null,
    revision: 1,
    vitalsRevision: 0,
    data: { vitals: {}, tempVitals: {}, conditions: [], ...data } as FreeData,
    notes: null,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

export function freeCharacterApi(
  record: ReturnType<typeof freeCharacter>,
): Record<string, MockHandler> {
  const rolls: Record<string, unknown>[] = [];
  return {
    [`GET /characters/${record.id}`]: () => ({ status: 200, body: record }),
    [`GET /characters/${record.id}/rolls`]: () => ({ status: 200, body: { rolls } }),
    [`POST /characters/${record.id}/rolls`]: ({ body }) => {
      const request = body as { sides: number; count?: number; modifier?: number; label?: string };
      const values = Array<number>(request.count ?? 1).fill(2);
      const roll = {
        id: `roll-${rolls.length}`,
        characterId: record.id,
        characterName: record.name,
        campaignId: record.campaignId,
        createdAt: now,
        mode: "sum",
        label: null,
        modifier: 0,
        ...request,
        rolls: values,
        total: values.reduce((sum, value) => sum + value, 0) + (request.modifier ?? 0),
      };
      rolls.unshift(roll);
      return { status: 200, body: roll };
    },
    [`PATCH /characters/${record.id}/vitals`]: ({ body }) => {
      const diff = body as {
        bars?: Record<string, number>;
        tempBars?: Record<string, number>;
        addConditions?: string[];
        removeConditions?: string[];
      };
      const known = new Map((record.data.bars ?? []).map((bar) => [bar.id, bar.max]));
      const asked = [...Object.keys(diff.bars ?? {}), ...Object.keys(diff.tempBars ?? {})];
      if (asked.some((id) => !known.has(id))) {
        return { status: 400, body: { error: { code: "invalid_character", message: "barra" } } };
      }
      Object.assign(record.data.tempVitals, diff.tempBars);
      for (const [id, delta] of Object.entries(diff.bars ?? {})) {
        const max = known.get(id) ?? 0;
        const temp = record.data.tempVitals[id] ?? 0;
        const absorbed = Math.min(temp, Math.max(0, -delta));
        const current = Math.min(max, record.data.vitals[id] ?? max);
        record.data.vitals[id] = Math.min(max, Math.max(0, current + delta + absorbed));
        if (absorbed) record.data.tempVitals[id] = temp - absorbed;
      }
      record.data.conditions = [...record.data.conditions, ...(diff.addConditions ?? [])].filter(
        (name) => !diff.removeConditions?.includes(name),
      );
      record.vitalsRevision += 1;
      return { status: 200, body: record };
    },
    [`PUT /characters/${record.id}/data`]: ({ body }) => {
      const sent = (body as { data: FreeData }).data;
      const { vitals, tempVitals, conditions } = record.data;
      record.data = {
        ...sent,
        vitals: { ...sent.vitals, ...vitals },
        tempVitals: { ...sent.tempVitals, ...tempVitals },
        conditions,
      };
      record.revision += 1;
      return { status: 200, body: record };
    },
    "POST /assets/sign": ok({ assets: [], expiresInSeconds: 3600 }),
  };
}
