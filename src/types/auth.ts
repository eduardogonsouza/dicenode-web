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
