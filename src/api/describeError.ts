import { ApiError } from "@/api/http";

const DEFAULT_MESSAGES: Record<string, string> = {
  not_found: "Isso não existe mais ou você não tem acesso.",
  forbidden: "Você não tem permissão para fazer isso.",
  conflict: "Isso mudou enquanto você estava na tela. Recarregue e tente de novo.",
  bad_request: "Confira os dados e tente de novo.",
  validation_error: "Confira os campos e tente de novo.",
  rate_limited: "Muitas tentativas seguidas. Espere um instante e tente de novo.",
  unauthorized: "A sua sessão terminou. Entre de novo.",
  network_error: "Não foi possível falar com o servidor. Confira a sua conexão.",
  limit_reached: "Você chegou ao limite de itens aqui. Apague o que não usa e tente de novo.",
  storage_full: "O armazenamento da conta está cheio. Apague imagens que não usa e tente de novo.",
  system_mismatch:
    "Essa ficha é de outro sistema. Só fichas do sistema da campanha ou Livres entram aqui.",
  offline: "Este app está configurado só para a mesa local, sem conta.",
};

const FALLBACK =
  "O servidor não conseguiu responder agora. Tente de novo em alguns segundos; se continuar, recarregue a página.";

export function describeError(error: unknown, messages: Record<string, string> = {}): string {
  if (!(error instanceof ApiError)) {
    return FALLBACK;
  }
  return messages[error.code] ?? DEFAULT_MESSAGES[error.code] ?? FALLBACK;
}

export function describeCode(code: string, messages: Record<string, string>): string {
  return messages[code] ?? FALLBACK;
}
