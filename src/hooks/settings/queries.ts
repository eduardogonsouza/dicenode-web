import { useQuery } from "@tanstack/react-query";
import { getIdentities } from "@/api/settings";

export function useIdentities() {
  return useQuery({ queryKey: ["identities"], queryFn: getIdentities });
}
