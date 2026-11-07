import { describe, expect, it } from "vitest";
import { sessionSchema } from "./schema";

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
  it("reads Go timestamps with nanoseconds", () => {
    expect(sessionSchema.parse(goResponse).expiresAt).toBe(Date.UTC(2026, 10, 8, 3, 4, 5, 123));
  });

  it("round-trips through storage", () => {
    const session = sessionSchema.parse(goResponse);
    expect(sessionSchema.parse(JSON.parse(JSON.stringify(session)))).toEqual(session);
  });

  it("rejects a broken expiry", () => {
    expect(sessionSchema.safeParse({ ...goResponse, expiresAt: "amanhã" }).success).toBe(false);
  });
});
