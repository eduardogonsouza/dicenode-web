interface Rgba {
  red: number;
  green: number;
  blue: number;
  alpha: number;
}

function parse(hex: string): Rgba {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})?$/i.exec(hex.trim());
  if (!match) throw new Error(`cor inválida: ${hex}`);
  const [, red = "0", green = "0", blue = "0", alpha] = match;
  return {
    red: parseInt(red, 16),
    green: parseInt(green, 16),
    blue: parseInt(blue, 16),
    alpha: alpha === undefined ? 1 : parseInt(alpha, 16) / 255,
  };
}

function toHex(channels: number[]) {
  return `#${channels.map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")}`;
}

function linear(channel: number) {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string) {
  const { red, green, blue } = parse(hex);
  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
}

export function blend(top: string, bottom: string): string {
  const over = parse(top);
  const base = parse(bottom);
  const mix = (upper: number, lower: number) => upper * over.alpha + lower * (1 - over.alpha);
  return toHex([mix(over.red, base.red), mix(over.green, base.green), mix(over.blue, base.blue)]);
}

export function contrastRatio(foreground: string, background: string): number {
  const first = luminance(foreground);
  const second = luminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}
