import type { z } from "zod";
import type * as schema from "@/lib/session/schema";

export type PlayStyle = z.output<typeof schema.playStyleSchema>;

export type Profile = z.output<typeof schema.profileSchema>;

export type Session = z.output<typeof schema.sessionSchema>;
