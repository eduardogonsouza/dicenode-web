import { cache } from "fabric";

export const FONTS: readonly { family: string; label: string }[] = [
  { family: "Special Elite", label: "Special Elite" },
  { family: "Courier Prime", label: "Courier Prime" },
  { family: "IM Fell English", label: "IM Fell English" },
  { family: "Old Standard TT", label: "Old Standard TT" },
  { family: "UnifrakturMaguntia", label: "UnifrakturMaguntia" },
  { family: "Caveat", label: "Caveat" },
  { family: "Rye", label: "Rye" },
  { family: "Saira Stencil One", label: "Saira Stencil One" },
  { family: "Libre Franklin Variable", label: "Libre Franklin" },
];

let stylesheets: Promise<unknown> | null = null;

function loadStylesheets() {
  stylesheets ??= Promise.all([
    import("@fontsource/special-elite/400.css"),
    import("@fontsource/im-fell-english/400.css"),
    import("@fontsource/im-fell-english/400-italic.css"),
    import("@fontsource/old-standard-tt/400.css"),
    import("@fontsource/old-standard-tt/400-italic.css"),
    import("@fontsource/old-standard-tt/700.css"),
    import("@fontsource/unifrakturmaguntia/400.css"),
    import("@fontsource/caveat/400.css"),
    import("@fontsource/caveat/700.css"),
    import("@fontsource/rye/400.css"),
    import("@fontsource/courier-prime/400-italic.css"),
    import("@fontsource/courier-prime/700-italic.css"),
    import("@fontsource-variable/libre-franklin/wght-italic.css"),
  ]);
  return stylesheets;
}

export function fontSpec(family: string, weight: number | string = 400, italic = false): string {
  const numeric = weight === "bold" ? 700 : weight === "normal" ? 400 : Number(weight) || 400;
  return `${italic ? "italic " : ""}${numeric} 40px "${family}"`;
}

export async function loadFonts(specs: Iterable<string>): Promise<void> {
  await loadStylesheets();
  await Promise.all([...new Set(specs)].map((spec) => document.fonts.load(spec).catch(() => null)));
  cache.clearFontCache();
}

export function loadDocumentFonts(): Promise<void> {
  return loadFonts(
    FONTS.flatMap(({ family }) => [
      fontSpec(family),
      fontSpec(family, 700),
      fontSpec(family, 400, true),
    ]),
  );
}
