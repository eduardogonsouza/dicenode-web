import { createContext, useContext } from "react";
import type { ConditionDef } from "@/types/ordem";
import { conditionEffect } from "@/utils/ordem/conditionEffect";

export const ConditionsContext = createContext<readonly ConditionDef[]>([]);

export function useConditionEffect() {
  const conditions = useContext(ConditionsContext);
  return (name: string) => conditionEffect(conditions, name);
}
