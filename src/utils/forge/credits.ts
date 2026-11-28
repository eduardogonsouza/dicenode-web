import type { ForgeImage, ForgeImageCredit } from "@/types/forge";

const COMMONS = "https://commons.wikimedia.org/wiki/File:";

const LICENSE_URL = {
  pd: "https://creativecommons.org/publicdomain/mark/1.0/",
  cc0: "https://creativecommons.org/publicdomain/zero/1.0/",
  ccBy2: "https://creativecommons.org/licenses/by/2.0/",
  ccBySa2: "https://creativecommons.org/licenses/by-sa/2.0/",
  ccBySa4: "https://creativecommons.org/licenses/by-sa/4.0/",
  noKnown: "https://www.flickr.com/commons/usage/",
};

const MUSEUM = "Australian National Maritime Museum on The Commons";

export const FORGE_IMAGES: Readonly<Record<ForgeImage, ForgeImageCredit>> = {
  "papel-velho": {
    file: "papel-velho.jpg",
    page: `${COMMONS}Old_Paper_texture.jpg`,
    author: "Arka09185 (gerada com Leonardo AI)",
    license: "Domínio público",
    licenseUrl: LICENSE_URL.pd,
  },
  fibra: {
    file: "fibra.jpg",
    page: `${COMMONS}Pergament.1.jpg`,
    author: "Membeth",
    license: "CC0",
    licenseUrl: LICENSE_URL.cc0,
  },
  pergaminho: {
    file: "pergaminho.jpg",
    page: `${COMMONS}Parchment.00.jpg`,
    author: "Caleb Kimbrough",
    license: "CC BY 2.0",
    licenseUrl: LICENSE_URL.ccBy2,
  },
  "pautado-amassado": {
    file: "pautado-amassado.jpg",
    page: `${COMMONS}Free_Wrinkled_Lined_Blank_Notebook_Paper_High_Resolution_Creative_Commons_(8077064004).jpg`,
    author: "Pink Sherbet Photography",
    license: "CC BY 2.0",
    licenseUrl: LICENSE_URL.ccBy2,
  },
  kraft: {
    file: "kraft.png",
    page: `${COMMONS}Kraft_tileable_1024x1024.png`,
    author: "Coyau",
    license: "Domínio público",
    licenseUrl: LICENSE_URL.pd,
  },
  "pasta-manila": {
    file: "pasta-manila.jpg",
    page: `${COMMONS}Manila_folder.jpg`,
    author: "allispossible.org.uk",
    license: "CC BY 2.0",
    licenseUrl: LICENSE_URL.ccBy2,
  },
  couro: {
    file: "couro.jpg",
    page: `${COMMONS}Free_dirty_distressed_scratched_leather_texture_for_layers_creative_commons_(3005071597).jpg`,
    author: "Pink Sherbet Photography",
    license: "CC BY 2.0",
    licenseUrl: LICENSE_URL.ccBy2,
  },
  "capa-couro": {
    file: "capa-couro.jpg",
    page: `${COMMONS}Free_antique_leather_book_cover_texture_for_layers_(2978544161).jpg`,
    author: "Pink Sherbet Photography",
    license: "CC BY 2.0",
    licenseUrl: LICENSE_URL.ccBy2,
  },
  "retrato-homem-1": {
    file: "retrato-homem-1.jpg",
    page: `${COMMONS}Portrait_of_a_man,_possibly_of_the_surname_%27Davis%27_(8180973529).jpg`,
    author: MUSEUM,
    license: "Sem restrições conhecidas",
    licenseUrl: LICENSE_URL.noKnown,
  },
  "retrato-homem-2": {
    file: "retrato-homem-2.jpg",
    page: `${COMMONS}Portrait_of_a_man_(possibly_of_the_surname_Waddell)_(8188617435).jpg`,
    author: MUSEUM,
    license: "Sem restrições conhecidas",
    licenseUrl: LICENSE_URL.noKnown,
  },
  "retrato-mulher-1": {
    file: "retrato-mulher-1.jpg",
    page: `${COMMONS}Portrait_of_a_woman_(8180955473).jpg`,
    author: MUSEUM,
    license: "Sem restrições conhecidas",
    licenseUrl: LICENSE_URL.noKnown,
  },
  "retrato-mulher-2": {
    file: "retrato-mulher-2.jpg",
    page: `${COMMONS}Portrait_of_an_unknown_woman_(8434218942).jpg`,
    author: MUSEUM,
    license: "Sem restrições conhecidas",
    licenseUrl: LICENSE_URL.noKnown,
  },
  "rua-neblina": {
    file: "rua-neblina.jpg",
    page: `${COMMONS}Foggy_winter_night_in_Donetsk1.jpg`,
    author: "Anton Vakulenko",
    license: "CC BY-SA 2.0",
    licenseUrl: LICENSE_URL.ccBySa2,
  },
  "casa-abandonada": {
    file: "casa-abandonada.jpg",
    page: `${COMMONS}2005_year_-_Abandoned_village_in_the_Tver_region._Village_houses_in_Russia.jpg`,
    author: "Dmitry Makeev",
    license: "CC BY-SA 4.0",
    licenseUrl: LICENSE_URL.ccBySa4,
  },
  "cidade-noite": {
    file: "cidade-noite.jpg",
    page: `${COMMONS}Flickr_-_paul_bica_-_foggy_night.jpg`,
    author: "paul (dex) bica",
    license: "CC BY 2.0",
    licenseUrl: LICENSE_URL.ccBy2,
  },
};

export const FORGE_IMAGE_KEYS = Object.keys(FORGE_IMAGES) as ForgeImage[];

export function forgeImagePath(image: ForgeImage): string {
  return `/forge/${FORGE_IMAGES[image].file}`;
}

export function isForgeImage(value: string): value is ForgeImage {
  return Object.hasOwn(FORGE_IMAGES, value);
}

export function forgeImageOfPath(path: string): ForgeImage | null {
  const file = path.startsWith("/forge/") ? path.slice("/forge/".length) : null;
  if (!file) return null;
  return FORGE_IMAGE_KEYS.find((key) => FORGE_IMAGES[key].file === file) ?? null;
}
