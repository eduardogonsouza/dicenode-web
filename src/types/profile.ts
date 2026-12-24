import type { z } from "zod";
import type * as schema from "@/utils/profile/schema";

export type UserProfile = z.output<typeof schema.userProfileSchema>;
export type ProfileVisibility = z.output<typeof schema.profileVisibilitySchema>;
export type ProfileSection = "identity" | "about" | "play" | "limits" | "showcase" | "visibility";
export type StorageUsage = z.output<typeof schema.storageUsageSchema>;
