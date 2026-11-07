import { ApiError } from "@/lib/api/http";

const MESSAGES: Record<string, string> = {
  invalid_credentials: "E-mail ou senha incorretos.",
  email_not_confirmed:
    "Confirme seu e-mail antes de entrar. O link chegou na sua caixa de entrada.",
  over_email_send_rate_limit:
    "Já enviamos um e-mail agora há pouco. Espere um minuto e peça de novo.",
  rate_limited: "Muitas tentativas seguidas. Espere um instante e tente de novo.",
  weak_password: "Use uma senha com pelo menos 12 caracteres, misturando letras e números.",
  same_password: "A nova senha precisa ser diferente da atual.",
  conflict: "Este e-mail já tem uma conta. Entre com ele ou recupere a senha.",
  bad_request: "Este link expirou ou já foi usado. Peça um novo.",
  validation_error: "Confira os campos e tente de novo.",
  network_error: "Não foi possível falar com o servidor. Confira a sua conexão.",
  offline: "Este app está configurado só para a mesa local, sem conta.",
};

const OAUTH_MESSAGES: Record<string, string> = {
  access_denied: "O login foi cancelado no provedor.",
  email_not_verified:
    "O provedor não confirmou o seu e-mail. Confirme o e-mail lá e tente de novo.",
  oauth_state_invalid: "Este login expirou. Comece de novo pela tela de entrada.",
  oauth_failed: "O provedor não respondeu como esperado. Tente de novo.",
  invalid_request: "O retorno do provedor veio incompleto. Tente de novo.",
};

const FALLBACK = "Algo deu errado do nosso lado. Tente de novo em instantes.";

export function describeAuthError(error: unknown): string {
  return error instanceof ApiError ? (MESSAGES[error.code] ?? FALLBACK) : FALLBACK;
}

export function describeOAuthError(code: string): string {
  return OAUTH_MESSAGES[code] ?? FALLBACK;
}

export function isUnconfirmedEmail(error: unknown): boolean {
  return error instanceof ApiError && error.code === "email_not_confirmed";
}
