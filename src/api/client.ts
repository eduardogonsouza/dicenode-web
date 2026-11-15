import axios from "axios";
import type { z } from "zod";
import { freshSession, refreshSession } from "@/utils/session/refresh";
import { clearSession } from "@/utils/session/store";
import type { RequestOptions } from "@/types/api";
import { ApiError, requestWith } from "@/api/http";

declare module "axios" {
  interface AxiosRequestConfig {
    retried?: boolean;
    staleRefreshToken?: string;
  }
}

const authed = axios.create();

authed.interceptors.request.use(async (config) => {
  const session = await freshSession();
  if (!session) {
    throw new ApiError(401, "unauthorized", "autenticação necessária");
  }
  config.headers.Authorization = `Bearer ${session.accessToken}`;
  config.staleRefreshToken = session.refreshToken;
  return config;
});

authed.interceptors.response.use(undefined, async (error: unknown) => {
  if (!axios.isAxiosError(error) || error.response?.status !== 401 || !error.config) {
    throw error;
  }
  const { config } = error;
  if (config.retried || !config.staleRefreshToken) {
    clearSession();
    throw error;
  }
  const renewed = await refreshSession(config.staleRefreshToken);
  if (!renewed) {
    throw error;
  }
  return authed.request({ ...config, retried: true });
});

export function apiFetch<T>(
  path: string,
  schema: z.ZodType<T>,
  options: Omit<RequestOptions, "token"> = {},
): Promise<T> {
  return requestWith(authed, path, schema, options);
}
