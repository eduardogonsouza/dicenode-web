import { z } from "zod";

export const linkSchema = z.object({ url: z.string().min(1) });

export const identitiesSchema = z.object({
  identities: z.array(z.object({ provider: z.enum(["google", "discord"]), email: z.string() })),
});
