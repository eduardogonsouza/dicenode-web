export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_BYTES = 72;

export function describePasswordProblem(password: string, confirmation?: string): string | null {
  if ([...password].length < MIN_PASSWORD_LENGTH) {
    return `A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) {
    return "A senha ficou longa demais. Use até 72 letras sem acento.";
  }
  if (!/\p{L}/u.test(password) || !/\d/.test(password)) {
    return "Misture letras e números na senha.";
  }
  if (confirmation !== undefined && password !== confirmation) {
    return "As duas senhas não são iguais.";
  }
  return null;
}
