import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/http";
import { describeAuthError, describeOAuthError, isUnconfirmedEmail } from "./errors";

describe("auth errors", () => {
  it("translates the Go error codes", () => {
    expect(describeAuthError(new ApiError(401, "invalid_credentials", "x"))).toBe(
      "E-mail ou senha incorretos.",
    );
    expect(describeAuthError(new ApiError(409, "conflict", "x"))).toMatch(/já tem uma conta/);
  });

  it("never shows the server's own message for unknown codes", () => {
    const message = describeAuthError(new ApiError(500, "internal_error", "pq: deadlock"));
    expect(message).not.toMatch(/deadlock/);
  });

  it("covers errors that are not from the API", () => {
    expect(describeAuthError(new TypeError("boom"))).not.toMatch(/boom/);
  });

  it("recognizes an unconfirmed e-mail", () => {
    expect(isUnconfirmedEmail(new ApiError(403, "email_not_confirmed", "x"))).toBe(true);
    expect(isUnconfirmedEmail(new ApiError(401, "invalid_credentials", "x"))).toBe(false);
  });

  it("explains provider errors from the OAuth callback", () => {
    expect(describeOAuthError("access_denied")).toMatch(/cancelado/);
    expect(describeOAuthError("something_new")).toMatch(/Tente de novo/);
  });
});
