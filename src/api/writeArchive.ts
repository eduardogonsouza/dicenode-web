import type { z } from "zod";
import { apiFetch } from "@/api/client";
import type { RequestOptions } from "@/types/api";
import { tellOtherTabs } from "@/utils/archive/otherTabs";

export async function writeArchive<T>(
  path: string,
  schema: z.ZodType<T>,
  options: Omit<RequestOptions, "token">,
): Promise<T> {
  const saved = await apiFetch(path, schema, options);
  tellOtherTabs();
  return saved;
}
