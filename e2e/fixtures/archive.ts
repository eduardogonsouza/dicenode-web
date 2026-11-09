const now = "2026-11-08T21:00:00Z";

function portraitUrl(color: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#1c1215"/><circle cx="50" cy="38" r="17" fill="${color}"/><path d="M26 100 C26 66 38 56 50 56 C62 56 74 66 74 100 Z" fill="${color}"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const ids = {
  zumbi: "a1a1a1a1-0000-4000-8000-000000000001",
  agatha: "a1a1a1a1-0000-4000-8000-000000000002",
  vulto: "a1a1a1a1-0000-4000-8000-000000000003",
  zumbiSheet: "b2b2b2b2-0000-4000-8000-000000000001",
  vultoSheet: "b2b2b2b2-0000-4000-8000-000000000003",
  espectroSheet: "b2b2b2b2-0000-4000-8000-000000000004",
  bau: "c3c3c3c3-0000-4000-8000-000000000001",
  zumbiImage: "d4d4d4d4-0000-4000-8000-000000000001",
  vultoImage: "d4d4d4d4-0000-4000-8000-000000000003",
  bauImage: "d4d4d4d4-0000-4000-8000-000000000009",
};

function token(id: string, name: string, imageAssetId: string | null, color = "#e9e3cf") {
  return {
    id,
    name,
    color,
    frame: "circle",
    opacity: 1,
    defaultSize: 50,
    rotation: 0,
    mirrorX: false,
    mirrorY: false,
    showLabel: false,
    imageAssetId,
    variantAssetIds: null,
    createdAt: now,
    updatedAt: now,
  };
}

function creature(id: string, name: string, data: Record<string, unknown>) {
  return {
    id,
    name,
    system: "ordem-paranormal",
    imageAssetId: null,
    data,
    notes: null,
    createdAt: now,
    updatedAt: now,
  };
}

export const tokenItems = [
  { ...token(ids.zumbi, "Zumbi de Sangue", ids.zumbiImage, "#e06a52"), defaultSize: 100 },
  token(ids.agatha, "Agatha", null),
  token(ids.vulto, "Vulto", ids.vultoImage, "#e06a52"),
];

export const creatures = [
  creature(ids.zumbiSheet, "Zumbi de Sangue", {
    libraryItemId: ids.zumbi,
    elemento: "sangue",
    vd: 40,
    pv: 100,
    defesa: 19,
    agi: 2,
    for: 4,
    int: 0,
    pre: 1,
    vig: 4,
    attacks: [{ id: "atk-1", name: "Garras", bonus: 12, damage: "2d6+4 corte", notes: "" }],
    sk_luta: true,
    sk_luta_treino: 10,
  }),
  creature(ids.vultoSheet, "Vulto", { libraryItemId: ids.vulto, elemento: "medo", vd: 20 }),
  creature(ids.espectroSheet, "Espectro", {
    elemento: "morte",
    vd: 60,
    acoes: "Toque gélido. +14 (3d8 frio).",
  }),
];

export const objectItems = [
  {
    id: ids.bau,
    name: "Baú",
    defaultWidth: 100,
    defaultHeight: 66,
    defaultLayer: "below-tokens",
    lockAspectRatio: true,
    imageAssetId: ids.bauImage,
    createdAt: now,
    updatedAt: now,
  },
];

export const signedAssets = {
  assets: [
    [ids.zumbiImage, "#e0374a"],
    [ids.vultoImage, "#3aa76d"],
    [ids.bauImage, "#8a5a2e"],
  ].map(([id, color]) => ({
    id,
    contentType: "image/webp",
    sizeBytes: 1000,
    url: portraitUrl(color ?? "#fff"),
  })),
  expiresInSeconds: 3600,
};
