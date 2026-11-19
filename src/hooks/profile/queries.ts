import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getOwnProfile, getUserProfile, listUserRolls, saveProfileSection } from "@/api/profile";
import { keepProfile } from "@/api/settings";
import { getSession } from "@/utils/session/store";
import type { ProfileSection } from "@/types/profile";

const ROLLS_PAGE_SIZE = 50;

export const profileKeys = {
  own: ["profile", "own"],
  user: (id: string) => ["profile", "user", id],
  rolls: (id: string) => ["profile", "rolls", id],
} as const;

export function useOwnProfile() {
  return useQuery({ queryKey: profileKeys.own, queryFn: getOwnProfile });
}

export function useUserProfile(userId: string) {
  return useQuery({ queryKey: profileKeys.user(userId), queryFn: () => getUserProfile(userId) });
}

export function useUserRolls(userId: string) {
  return useInfiniteQuery({
    queryKey: profileKeys.rolls(userId),
    queryFn: ({ pageParam }) => listUserRolls(userId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.length === ROLLS_PAGE_SIZE ? lastPage.at(-1)?.createdAt : undefined,
  });
}

export function useSaveProfileSection(section: ProfileSection) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: unknown) => saveProfileSection(section, body),
    onSuccess: (profile) => {
      client.setQueryData(profileKeys.own, profile);
      client.setQueryData(profileKeys.user(profile.userId), profile);
      const session = getSession();
      if (session) {
        keepProfile({ ...session.profile, displayName: profile.displayName });
      }
    },
  });
}
