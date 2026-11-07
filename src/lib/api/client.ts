import type { z } from "zod";
import { freshSession, refreshSession } from "@/lib/session/refresh";
import { clearSession } from "@/lib/session/store";
import type { RequestOptions } from "@/types/api";
import { ApiError, sendRequest } from "./http";

const isUnauthorized = (error: unknown) => error instanceof ApiError && error.status === 401;

export async function apiFetch<T>(
  path: string,
  schema: z.ZodType<T>,
  options: Omit<RequestOptions, "token"> = {},
): Promise<T> {
  const session = await freshSession();
  if (!session) {
    throw new ApiError(401, "unauthorized", "autenticação necessária");
  }

  try {
    return await sendRequest(path, schema, { ...options, token: session.accessToken });
  } catch (error) {
    if (!isUnauthorized(error)) {
      throw error;
    }
    const renewed = await refreshSession(session.refreshToken);
    if (!renewed) {
      throw error;
    }
    try {
      return await sendRequest(path, schema, { ...options, token: renewed.accessToken });
    } catch (retryError) {
      if (isUnauthorized(retryError)) {
        clearSession();
      }
      throw retryError;
    }
  }
}
