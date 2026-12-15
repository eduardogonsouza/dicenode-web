import { defineNetworkFixture } from "@msw/playwright";
import type { Page } from "@playwright/test";
import { http, HttpResponse, type AnyHandler, type HttpHandler } from "msw";

export const FAKE_API = "http://api.dicenode.test";

export const profile = {
  id: "user-1",
  email: "mestre@example.com",
  displayName: "Mestre",
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-11-01T00:00:00Z",
};

export function tokens(
  suffix: string,
  user: typeof profile = profile,
  expiresInMs = 60 * 60 * 1_000,
) {
  return {
    accessToken: `access-${suffix}`,
    refreshToken: `refresh-${suffix}`,
    expiresAt: new Date(Date.now() + expiresInMs).toISOString(),
    profile: user,
  };
}

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "*",
};

const METHODS = {
  GET: http.get,
  POST: http.post,
  PUT: http.put,
  PATCH: http.patch,
  DELETE: http.delete,
} as const;

export interface MockReply {
  status: number;
  body?: unknown;
  raw?: Uint8Array;
  contentType?: string;
}

export type MockHandler = (request: { body: unknown }) => MockReply | Promise<MockReply>;

export interface ApiCall {
  path: string;
  body: unknown;
  auth: string | null;
}

async function bodyOf(request: Request): Promise<unknown> {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    return null;
  }
  const text = await request.text();
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function reply({ status, body, raw, contentType }: MockReply) {
  if (raw !== undefined) {
    return new HttpResponse(new Uint8Array(raw), {
      status,
      headers: { ...corsHeaders, "content-type": contentType ?? "application/octet-stream" },
    });
  }
  return body === undefined
    ? new HttpResponse(null, { status, headers: corsHeaders })
    : HttpResponse.json(body, { status, headers: corsHeaders });
}

function routeHandler(key: string, handler: MockHandler, calls: ApiCall[]): HttpHandler {
  const [method = "GET", target = "/"] = key.split(" ");
  const expected = new URL(target, FAKE_API);
  const route = METHODS[method as keyof typeof METHODS];
  return route(`${FAKE_API}${expected.pathname}`, async ({ request }) => {
    if (new URL(request.url).search !== expected.search) {
      return undefined;
    }
    const body = await bodyOf(request.clone());
    calls.push({ path: key, body, auth: request.headers.get("authorization") });
    return reply(await handler({ body }));
  });
}

const preflight = http.options(
  `${FAKE_API}/*`,
  () => new HttpResponse(null, { status: 204, headers: corsHeaders }),
);

function unmocked(calls: ApiCall[]) {
  return http.all(`${FAKE_API}/*`, async ({ request }) => {
    const url = new URL(request.url);
    calls.push({
      path: `${request.method} ${url.pathname}${url.search}`,
      body: await bodyOf(request.clone()),
      auth: request.headers.get("authorization"),
    });
    return reply({ status: 500, body: { error: { code: "internal_error", message: "sem mock" } } });
  });
}

export async function mockApi(
  page: Page,
  routes: Record<string, MockHandler>,
  sockets: AnyHandler[] = [],
) {
  const calls: ApiCall[] = [];
  const network = defineNetworkFixture({
    context: page.context(),
    handlers: [
      ...sockets,
      ...Object.entries(routes).map(([key, handler]) => routeHandler(key, handler, calls)),
      preflight,
      unmocked(calls),
    ],
  });
  await network.enable();
  return calls;
}

export async function storeSession(page: Page, session: unknown) {
  await page.addInitScript((value) => {
    window.localStorage.setItem("dicenode-session", JSON.stringify(value));
  }, session);
}

export const ok = (body: unknown) => () => ({ status: 200, body });
