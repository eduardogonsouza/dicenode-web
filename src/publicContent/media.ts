type Pair = readonly [width: number, height: number];
export interface Shot {
  size: Pair;
  shape: Pair;
  focus: readonly number[] | null;
}

export const sizes: Record<string, Pair> = {
  "capa-combate.webp": [1440, 900],
  "capa-criar.webp": [1440, 900],
  "capa-ficha.webp": [780, 1688],
  "capa-forja.webp": [1440, 900],
  "capa-nevoa.webp": [1440, 900],
  "capa-som.webp": [760, 1140],
  "mapa.webp": [2400, 1500],
  "mestre.webp": [2880, 1800],
  "papel-bilhete-de-resgate.webp": [550, 634],
  "papel-bilhete-dobrado.webp": [550, 634],
  "papel-carta-de-ameaca.webp": [550, 634],
  "papel-carta-lacrada.webp": [550, 636],
  "papel-carta-queimada.webp": [550, 636],
  "papel-cartaz-de-desaparecida.webp": [550, 636],
  "papel-conversa-no-celular.webp": [330, 680],
  "papel-dossie-confidencial.webp": [550, 636],
  "papel-ficha-policial.webp": [640, 426],
  "papel-foto-instantanea.webp": [550, 634],
  "papel-mapa-do-tesouro.webp": [640, 462],
  "papel-pagina-de-grimorio.webp": [550, 634],
  "papel-pagina-de-jornal-antigo.webp": [550, 634],
  "papel-quadro-de-camera-de-seguranca.webp": [640, 398],
  "papel-quadro-de-investigacao.webp": [640, 424],
  "papel-tabloide-sensacionalista.webp": [550, 636],
  "quadro-nevoa.webp": [960, 620],
  "quadro-parado.webp": [1440, 900],
  "quadro-tv.webp": [1400, 640],
  "sistemas/ordem-paranormal-capa.webp": [720, 960],
  "sistemas/fantasia-5e-capa.webp": [720, 960],
  "sistemas/sobrevivencia-zumbi-capa.webp": [720, 960],
  "sistemas/livre-capa.webp": [720, 960],
  "sistemas/fantasia-ficha-cel.webp": [780, 1688],
  "sistemas/zumbi-ficha-cel.webp": [780, 1688],
  "sistemas/livre-ficha-cel.webp": [780, 1688],
};

export const steps: Record<string, { wide: Shot; small: Shot }> = {
  "ficha-criar": {
    wide: { size: [1536, 1024], shape: [960, 640], focus: [82.05, 3.44, 16.07, 8.13] },
    small: { size: [704, 800], shape: [440, 500], focus: [60.85, 4.4, 35.06, 10.4] },
  },
  "pistas-modelos": {
    wide: { size: [1536, 1024], shape: [960, 640], focus: [0.83, 22.98, 98.85, 8.13] },
    small: { size: [704, 800], shape: [440, 500], focus: [0.91, 29.42, 98.41, 10.4] },
  },
  "tv-jogadores": {
    wide: { size: [1920, 1120], shape: [1200, 700], focus: null },
    small: { size: [1216, 1024], shape: [760, 640], focus: null },
  },
  "nevoa-cenas": {
    wide: { size: [1536, 1024], shape: [960, 640], focus: [1.35, 11.09, 13.54, 33.69] },
    small: { size: [704, 800], shape: [440, 500], focus: [2.95, 14.2, 29.55, 43.12] },
  },
  "nevoa-cobrir": {
    wide: { size: [1536, 1024], shape: [960, 640], focus: [29.11, 78.59, 30.53, 6.88] },
    small: { size: [704, 800], shape: [440, 500], focus: [16.7, 72.6, 66.6, 8.8] },
  },
  "som-tipos": {
    wide: { size: [1536, 1024], shape: [960, 640], focus: [60.52, 47.48, 36.88, 10] },
    small: { size: [704, 800], shape: [440, 500], focus: [13.86, 43.58, 80.45, 12.8] },
  },
  "tv-abrir": {
    wide: { size: [1536, 1024], shape: [960, 640], focus: [60.1, 77.81, 37.71, 8.13] },
    small: { size: [704, 800], shape: [440, 500], focus: [12.95, 44.79, 82.27, 10.4] },
  },
  "pistas-guardar": {
    wide: { size: [1536, 1024], shape: [960, 640], focus: [26.78, 23.29, 12.88, 7.5] },
    small: { size: [704, 800], shape: [440, 500], focus: [57.52, 29.82, 28.1, 9.6] },
  },
  "som-parar": {
    wide: { size: [1536, 1024], shape: [960, 640], focus: [30.06, 10.16, 13.17, 8.75] },
    small: { size: [704, 800], shape: [440, 500], focus: [65.59, 13, 28.73, 11.2] },
  },
  "tv-proxima": {
    wide: { size: [1536, 1024], shape: [960, 640], focus: [1.35, 11.09, 13.54, 33.69] },
    small: { size: [704, 800], shape: [440, 500], focus: [2.95, 14.2, 29.55, 43.12] },
  },
  "nevoa-trocar": {
    wide: { size: [1536, 1024], shape: [960, 640], focus: [72.69, 0.47, 17.52, 8.05] },
    small: { size: [704, 800], shape: [440, 500], focus: [40.42, 0.6, 38.22, 10.3] },
  },
  "ficha-origem": {
    wide: { size: [1536, 1024], shape: [960, 640], focus: [1.04, 33.43, 42.81, 30.31] },
    small: { size: [704, 800], shape: [440, 500], focus: [3.18, 30.59, 93.41, 38.8] },
  },
  "nevoa-revelar": {
    wide: { size: [1536, 1024], shape: [960, 640], focus: [54.79, 37.6, 23.38, 30.88] },
    small: { size: [704, 800], shape: [440, 500], focus: [24.53, 30.33, 51.02, 39.53] },
  },
  "nevoa-jogadores": {
    wide: { size: [1920, 1120], shape: [1200, 700], focus: null },
    small: { size: [1216, 1024], shape: [760, 640], focus: null },
  },
  "som-cena": {
    wide: { size: [1536, 1024], shape: [960, 640], focus: [60.62, 64.82, 36.67, 21.88] },
    small: { size: [704, 800], shape: [440, 500], focus: [14.09, 35.98, 80, 28] },
  },
  "som-volumes": {
    wide: { size: [1536, 1024], shape: [960, 640], focus: [84.06, 48.42, 14.17, 37.81] },
    small: { size: [704, 800], shape: [440, 500], focus: [65.23, 25.77, 30.91, 48.4] },
  },
  "pistas-escrever": {
    wide: { size: [1536, 1024], shape: [960, 640], focus: [18.39, 77.03, 69.29, 9.38] },
    small: { size: [704, 800], shape: [440, 500], focus: [0.68, 70.6, 98.64, 12] },
  },
  "ficha-classe": {
    wide: { size: [1536, 1024], shape: [960, 640], focus: [1.04, 57.61, 85.42, 41.92] },
    small: { size: [704, 800], shape: [440, 500], focus: [1.36, 19.74, 97.95, 59.28] },
  },
  "ficha-atributos": {
    wide: { size: [1536, 1024], shape: [960, 640], focus: [21.83, 25.25, 43.88, 63.59] },
    small: { size: [768, 768], shape: [480, 480], focus: [7.21, 4.51, 87.75, 84.79] },
  },
  catalogo: {
    wide: { size: [1920, 1200], shape: [1200, 750], focus: null },
    small: { size: [896, 896], shape: [560, 560], focus: null },
  },
  "som-zona": {
    wide: { size: [1536, 1024], shape: [960, 640], focus: [23.44, 15.69, 41.46, 67.74] },
    small: { size: [704, 800], shape: [440, 500], focus: [4.77, 6.68, 90.45, 86.71] },
  },
  "ficha-pericias": {
    wide: { size: [1536, 1024], shape: [960, 640], focus: [0.42, 49.54, 70.69, 50] },
    small: { size: [768, 800], shape: [480, 500], focus: [0.63, 20.41, 98.75, 64.8] },
  },
  "ficha-identidade": {
    wide: { size: [1920, 1120], shape: [1200, 700], focus: [83.46, 80.47, 14.12, 8] },
    small: { size: [704, 928], shape: [440, 580], focus: [54.9, 83.33, 38.51, 9.66] },
  },
  "pistas-revelar": {
    wide: { size: [1536, 1024], shape: [960, 640], focus: [52.6, 55.16, 25.21, 8.13] },
    small: { size: [704, 800], shape: [440, 500], focus: [22.5, 44.8, 55, 10.4] },
  },
  "fantasia-guia": {
    wide: { size: [1920, 1200], shape: [1200, 750], focus: null },
    small: { size: [704, 800], shape: [440, 500], focus: null },
  },
  "fantasia-catalogo": {
    wide: { size: [1920, 1200], shape: [1200, 750], focus: null },
    small: { size: [704, 800], shape: [440, 500], focus: null },
  },
  "fantasia-ficha": {
    wide: { size: [1920, 1200], shape: [1200, 750], focus: null },
    small: { size: [704, 800], shape: [440, 500], focus: null },
  },
  "zumbi-guia": {
    wide: { size: [1920, 1200], shape: [1200, 750], focus: null },
    small: { size: [704, 800], shape: [440, 500], focus: null },
  },
  "zumbi-catalogo": {
    wide: { size: [1920, 1200], shape: [1200, 750], focus: null },
    small: { size: [704, 800], shape: [440, 500], focus: null },
  },
  "zumbi-ficha": {
    wide: { size: [1920, 1200], shape: [1200, 750], focus: null },
    small: { size: [704, 800], shape: [440, 500], focus: null },
  },
  "livre-guia": {
    wide: { size: [1920, 1200], shape: [1200, 750], focus: null },
    small: { size: [704, 800], shape: [440, 500], focus: null },
  },
  "livre-catalogo": {
    wide: { size: [1920, 1200], shape: [1200, 750], focus: null },
    small: { size: [704, 800], shape: [440, 500], focus: null },
  },
  "livre-ficha": {
    wide: { size: [1920, 1200], shape: [1200, 750], focus: null },
    small: { size: [704, 800], shape: [440, 500], focus: null },
  },
};
