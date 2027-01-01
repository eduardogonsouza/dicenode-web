import { createContext, useContext } from "react";
import { conditionEffect } from "@/utils/systems/conditionEffect";

export interface KnownCondition {
  id: string;
  kind: string;
  name: string;
  description: string;
  homebrew: boolean;
  draft: boolean;
}

export interface KnownConditions {
  conditions: readonly KnownCondition[];
  isPending: boolean;
  error: unknown;
  retry: () => void;
}

export const ConditionsContext = createContext<KnownConditions>({
  conditions: [],
  isPending: false,
  error: null,
  retry: () => undefined,
});

export const useKnownConditions = () => useContext(ConditionsContext);

export function useConditionEffect() {
  const { conditions } = useKnownConditions();
  return (name: string) => conditionEffect(conditions, name);
}
