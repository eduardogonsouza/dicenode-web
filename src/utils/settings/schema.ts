import { z } from "zod";

export const identitiesSchema = z.object({
  identities: z.array(z.object({ provider: z.enum(["google", "discord"]), email: z.string() })),
});
