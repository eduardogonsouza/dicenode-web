import type { z } from "zod";
import type * as schema from "@/utils/session/schema";

export type OAuthProvider = "google" | "discord";

export interface AuthFormState {
  status: "idle" | "error" | "done";
  message?: string;
  email?: string;
  displayName?: string;
  unconfirmed?: boolean;
}

export interface SignUpInput {
  email: string;
  password: string;
  displayName?: string;
}

export interface PasswordChange {
  currentPassword?: string;
  newPassword: string;
}

export type PlayStyle = z.output<typeof schema.playStyleSchema>;

export type Profile = z.output<typeof schema.profileSchema>;

export type Session = z.output<typeof schema.sessionSchema>;
