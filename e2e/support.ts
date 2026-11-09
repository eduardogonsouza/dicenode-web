import type { Page, Route } from "@playwright/test";
import { FAKE_API } from "../playwright.config";

export const profile = {
  id: "user-1",
  email: "mestre@example.com",
  displayName: "Mestre",
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-11-01T00:00:00Z",
};

export function tokens(suffix: string, expiresInMs = 60 * 60 * 1_000) {
  return {
    accessToken: `access-${suffix}`,
    refreshToken: `refresh-${suffix}`,
    expiresAt: new Date(Date.now() + expiresInMs).toISOString(),
    profile,
  };
}

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "*",
};

type Handler = (route: Route) => { status: number; body?: unknown };

export async function mockApi(page: Page, handlers: Record<string, Handler>) {
  const calls: { path: string; body: unknown; auth: string | null }[] = [];
  await page.route(`${FAKE_API}/**`, async (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }
    const url = new URL(request.url());
    const path = `${url.pathname}${url.search}`;
    const key = `${request.method()} ${path}`;
    calls.push({
      path: key,
      body: request.postDataJSON(),
      auth: request.headers().authorization ?? null,
    });
    const handler = handlers[key];
    const { status, body } = handler
      ? handler(route)
      : { status: 500, body: { error: { code: "internal_error", message: "sem mock" } } };
    await route.fulfill({
      status,
      headers: corsHeaders,
      contentType: "application/json",
      body: body === undefined ? "" : JSON.stringify(body),
    });
  });
  return calls;
}

export async function storeSession(page: Page, session: unknown) {
  await page.addInitScript((value) => {
    window.localStorage.setItem("dicenode-session", JSON.stringify(value));
  }, session);
}

export const ok = (body: unknown) => () => ({ status: 200, body });
export const failure = (status: number, code: string) => () => ({
  status,
  body: { error: { code, message: code } },
});
