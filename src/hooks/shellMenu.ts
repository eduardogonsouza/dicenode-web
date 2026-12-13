import { createContext, useContext } from "react";

export const ShellMenuContext = createContext<(() => void) | null>(null);

export function useShellMenu() {
  return useContext(ShellMenuContext);
}
