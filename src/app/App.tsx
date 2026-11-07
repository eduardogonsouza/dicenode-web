import { TooltipProvider } from "@/components/Tooltip";
import { TabletopShell } from "@/features/tabletop/shell/TabletopShell";

export function App() {
  return (
    <TooltipProvider>
      <TabletopShell />
    </TooltipProvider>
  );
}
