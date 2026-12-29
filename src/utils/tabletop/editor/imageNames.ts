export const MAX_IMAGE_NAME = 48;

const CAMERA_JUNK = /^(img|dsc|dscn|dcim|pxl|mvimg|screenshot|wa\d+|\(\d+\)|\d{3,})$/i;

export function cleanImageName(fileName: string): string {
  const words = fileName
    .replace(/\.[^.]+$/, "")
    .split(/[\s_-]+/)
    .filter(Boolean);
  const meaningful = words.filter((word) => !CAMERA_JUNK.test(word));
  const name = (meaningful.length > 0 ? meaningful : words)
    .join(" ")
    .slice(0, MAX_IMAGE_NAME)
    .trim();
  return name ? name.charAt(0).toLocaleUpperCase("pt-BR") + name.slice(1) : "Imagem";
}
