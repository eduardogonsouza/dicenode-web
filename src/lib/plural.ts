const numbers = new Intl.NumberFormat("pt-BR");

export function plural(count: number, one: string, other: string): string {
  return `${numbers.format(count)} ${count >= 1 && count < 2 ? one : other}`;
}
