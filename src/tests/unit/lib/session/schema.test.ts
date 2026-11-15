import { describe, expect, it } from "vitest";
import { sessionSchema } from "@/utils/session/schema";

const goResponse = {
  accessToken: "access",
  refreshToken: "refresh",
  expiresAt: "2026-11-08T03:04:05.123456789Z",
  profile: {
    id: "user-1",
    email: "mestre@example.com",
    displayName: null,
    createdAt: "2026-11-01T00:00:00Z",
    updatedAt: "2026-11-01T00:00:00Z",
  },
};

describe("sessionSchema", () => {
  it("round-trips through storage", () => {
    const session = sessionSchema.parse(goResponse);
    expect(sessionSchema.parse(JSON.parse(JSON.stringify(session)))).toEqual(session);
  });
});
