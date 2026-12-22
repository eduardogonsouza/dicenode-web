export const MAX_CRIS_LINKS = 20;

const SHEET_ID = /(?:^|\/)([A-Za-z0-9]{20})(?=[/?#]|$)/;

export const crisSheetKey = (link: string) => SHEET_ID.exec(link)?.[1] ?? link;

export function crisLinks(text: string): string[] {
  const links = text.split(/[\s,;]+/).filter(Boolean);
  return [...new Map(links.map((link) => [crisSheetKey(link), link])).values()];
}
