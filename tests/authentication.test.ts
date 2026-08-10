import { describe, expect, it } from "vitest";
import { resolveRequest } from "../src/domain";

describe("bearer authentication", () => {
  it("reports a clear error when no token is provided", () => {
    expect(resolveRequest({
      id: "request-1",
      name: "Protected request",
      method: "GET",
      path: "https://example.test",
      body: { type: "none" },
      authentication: { mode: "bearer" },
    }, {})).toEqual({
      ok: false,
      errors: ["Bearer token is required"],
    });
  });
});
