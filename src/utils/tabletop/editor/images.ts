const INLINE_LIMIT = 2_048;
const PLACEHOLDER = "dicenode-image:";

type KeyOf = (dataUrl: string) => string | undefined;

export function isStoredImage(value: string): boolean {
  return value.length > INLINE_LIMIT && value.startsWith("data:image/");
}

export function mapStrings(value: unknown, map: (text: string) => string): unknown {
  if (typeof value === "string") {
    return map(value);
  }
  if (Array.isArray(value)) {
    return value.map((item) => mapStrings(item, map));
  }
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, mapStrings(item, map)]),
    );
  }
  return value;
}

function visitStrings(value: unknown, visit: (text: string) => void): void {
  mapStrings(value, (text) => {
    visit(text);
    return text;
  });
}

export function collectImages(value: unknown): string[] {
  const found = new Set<string>();
  visitStrings(value, (text) => {
    if (isStoredImage(text)) {
      found.add(text);
    }
  });
  return [...found];
}

export function collectPlaceholders(value: unknown): string[] {
  const found = new Set<string>();
  visitStrings(value, (text) => {
    if (text.startsWith(PLACEHOLDER)) {
      found.add(text.slice(PLACEHOLDER.length));
    }
  });
  return [...found];
}

export function dehydrate(value: unknown, keyOf: KeyOf): unknown {
  return mapStrings(value, (text) => {
    const key = isStoredImage(text) ? keyOf(text) : undefined;
    return key ? `${PLACEHOLDER}${key}` : text;
  });
}

export function hydrate(value: unknown, imageOf: (key: string) => string | undefined): unknown {
  return mapStrings(value, (text) =>
    text.startsWith(PLACEHOLDER) ? (imageOf(text.slice(PLACEHOLDER.length)) ?? text) : text,
  );
}

export async function imageKey(dataUrl: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(dataUrl));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
