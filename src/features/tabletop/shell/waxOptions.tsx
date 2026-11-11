import { Swatch } from "@/components/PaperControls";
import { waxColors } from "@/features/tabletop/stage/canvasTheme";

export const WAX_OPTIONS = waxColors.map(({ name, value }) => ({
  value: value as string,
  name,
  label: <Swatch color={value} />,
}));
