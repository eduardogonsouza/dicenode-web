import { useQuery } from "@tanstack/react-query";
import { deleteAccountSound, listAccountSounds } from "@/api/sounds";
import { useAction } from "@/hooks/campaigns/queries";

export const accountSoundsKey = ["library", "sounds"] as const;

export function useAccountSounds(enabled: boolean) {
  return useQuery({ queryKey: accountSoundsKey, queryFn: listAccountSounds, enabled });
}

export function useDeleteAccountSound() {
  return useAction(deleteAccountSound, [accountSoundsKey]);
}
