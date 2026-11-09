import { z } from "zod";
import { env } from "@/lib/env";
import type { RequestOptions } from "@/types/api";

export const REQUEST_TIMEOUT_MS = 30_000;
export const UPLOAD_TIMEOUT_MS = 120_000;

const errorBody = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

function errorFrom(status: number, payload: unknown): ApiError {
  const parsed = errorBody.safeParse(payload);
  return parsed.success
    ? new ApiError(status, parsed.data.error.code, parsed.data.error.message)
    : new ApiError(status, `http_${status}`, "resposta inesperada do servidor");
}

export function apiUrl(path: string): string {
  if (env.apiBaseUrl === null) {
    throw new ApiError(0, "offline", "este app está configurado só para uso local");
  }
  return `${env.apiBaseUrl}${path}`;
}

export async function sendRequest<T>(
  path: string,
  schema: z.ZodType<T>,
  { method = "GET", body, token, headers: extraHeaders, timeoutMs }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = { ...extraHeaders };
  const form = body instanceof FormData ? body : null;
  if (body !== undefined && !form) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      method,
      headers,
      body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
      signal: AbortSignal.timeout(timeoutMs ?? (form ? UPLOAD_TIMEOUT_MS : REQUEST_TIMEOUT_MS)),
    });
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(0, "network_error", "sem conexão com o servidor");
  }

  const payload: unknown =
    response.status === 204 ? undefined : await response.json().catch(() => undefined);
  if (!response.ok) {
    throw errorFrom(response.status, payload);
  }
  return schema.parse(payload);
}
