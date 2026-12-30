import { describeCode, describeError } from "@/api/describeError";
import { ApiError } from "@/api/http";

const AUTH_MESSAGES: Record<string, string> = {
  invalid_credentials: "E-mail ou senha incorretos.",
  too_many_login_attempts:
    "Muitas tentativas nesta conta. Espere 15 minutos ou recupere a senha para entrar agora.",
  email_not_confirmed:
    "Confirme seu e-mail antes de entrar. O link chegou na sua caixa de entrada.",
  over_email_send_rate_limit:
    "Já enviamos um e-mail agora há pouco. Espere um minuto e peça de novo.",
  weak_password: "Use uma senha com pelo menos 12 caracteres, misturando letras e números.",
  password_too_long:
    "Senha longa demais. Use até 72 caracteres; letras com acento contam como dois.",
  same_password: "A nova senha precisa ser diferente da atual.",
  conflict: "Este e-mail já tem uma conta. Entre com ele ou recupere a senha.",
  bad_request: "Este link expirou ou já foi usado. Peça um novo.",
};

const LOGIN_EXPIRED = "Este login expirou ou já foi usado. Comece de novo pela tela de entrada.";

const OAUTH_MESSAGES: Record<string, string> = {
  access_denied: "O login foi cancelado no provedor.",
  email_not_verified:
    "O provedor não confirmou o seu e-mail. Confirme o e-mail lá e tente de novo.",
  oauth_state_invalid: LOGIN_EXPIRED,
  oauth_failed: "O provedor não respondeu como esperado. Tente de novo.",
  invalid_request: "O retorno do provedor veio incompleto. Tente de novo.",
};

export function describeAuthError(error: unknown): string {
  return describeError(error, AUTH_MESSAGES);
}

export function describeExchangeError(error: unknown): string {
  return describeError(error, { bad_request: LOGIN_EXPIRED });
}

export function describeOAuthError(code: string): string {
  return describeCode(code, OAUTH_MESSAGES);
}

export function isUnconfirmedEmail(error: unknown): boolean {
  return error instanceof ApiError && error.code === "email_not_confirmed";
}
