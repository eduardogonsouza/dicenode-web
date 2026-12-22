import axios, { type AxiosInstance } from "axios";
import { z } from "zod";
import { env } from "@/utils/env";
import type { RequestOptions } from "@/types/api";

const REQUEST_TIMEOUT_MS = 30_000;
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

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }
  if (axios.isAxiosError(error) && error.response) {
    return errorFrom(error.response.status, error.response.data);
  }
  return new ApiError(0, "network_error", "sem conexão com o servidor");
}

export function apiUrl(path: string): string {
  if (env.apiBaseUrl === null) {
    throw new ApiError(0, "offline", "este app está configurado só para uso local");
  }
  return `${env.apiBaseUrl}${path}`;
}

export const http = axios.create({ timeout: REQUEST_TIMEOUT_MS });

export async function requestWith<T>(
  client: AxiosInstance,
  path: string,
  schema: z.ZodType<T>,
  { method = "GET", body, token, headers, timeoutMs, responseType }: RequestOptions = {},
): Promise<T> {
  let payload: unknown;
  try {
    const response = await client.request<unknown>({
      url: apiUrl(path),
      method,
      data: body,
      responseType,
      headers: token ? { ...headers, Authorization: `Bearer ${token}` } : headers,
      timeout: timeoutMs ?? (body instanceof FormData ? UPLOAD_TIMEOUT_MS : REQUEST_TIMEOUT_MS),
    });
    payload = response.status === 204 || response.data === "" ? undefined : response.data;
  } catch (error) {
    throw toApiError(error);
  }
  return schema.parse(payload);
}

export function sendRequest<T>(
  path: string,
  schema: z.ZodType<T>,
  options?: RequestOptions,
): Promise<T> {
  return requestWith(http, path, schema, options);
}
