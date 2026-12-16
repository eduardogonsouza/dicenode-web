export const canvasTheme = {
  boardGlow: "#1d2a2f",
  rulerBand: "#0d1416",
  rulerInk: "#6f8793",
  rulerTick: "#2a373d",
  plan: "#9fb0b6",
  chalk: "#e9e3cf",
  chalkDim: "#a9a593",
  waxRed: "#e06a52",
  tokenFill: "#1c262b",
  track: "#00000099",
  outline: "#0d1214",
  fogMaster: "#0e1316",
  fogPlayers: "#05080a",
  fogMasterOpacity: 0.78,
  fogGrain: "#bfbdad",
  exploredVeil: "#6b6b6b",
  template: "#9fb4cc",
  trigger: "#e0b04a",
  measure: "#e9e3cf",
} as const;

export const canvasFonts = {
  type: "'Courier Prime', 'Courier New', monospace",
  stencil: "'Saira Stencil One', sans-serif",
} as const;

export const waxColors = [
  { name: "Giz", value: "#e9e3cf" },
  { name: "Cera vermelha", value: "#e06a52" },
  { name: "Cera amarela", value: "#e0b04a" },
  { name: "Cera verde", value: "#7fb79a" },
  { name: "Cera azul", value: "#8fa9d9" },
] as const;
