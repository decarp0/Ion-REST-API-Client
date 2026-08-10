import { describe, expect, it } from "vitest";
import { resolveRequest, validateEnvironment, type RequestDefinition } from "../src/domain";
import { deleteSecret, getSecret, secretScope, setSecret } from "../src/modules/secrets/store";

const request: RequestDefinition = {
  id: "secret-request",
  name: "Secret request",
  method: "GET",
  path: "https://example.test/{{apiToken}}",
  headers: [{ name: "X-Token", value: "{{apiToken}}" }],
  body: { type: "none" },
  authentication: { mode: "none" },
};

describe("secure environment secrets", () => {
  it("builds scopes from collection, environment, and variable identity", () => {
    expect(secretScope("collection-a", "local", "apiToken"))
      .toBe("collection-a:local:apiToken");
    expect(secretScope("collection-a", "dev", "apiToken"))
      .not.toBe(secretScope("collection-a", "local", "apiToken"));
    expect(secretScope("collection-b", "local", "apiToken"))
      .not.toBe(secretScope("collection-a", "local", "apiToken"));
  });

  it("stores, reads, and deletes a secret through the storage boundary", async () => {
    const scope = secretScope("test-collection", "test-environment", "test-variable");
    await setSecret(scope, "top-secret");
    expect(await getSecret(scope)).toBe("top-secret");
    await deleteSecret(scope);
    expect(await getSecret(scope)).toBeUndefined();
  });

  it("accepts secret metadata without putting the value in environment JSON", () => {
    const result = validateEnvironment({
      schemaVersion: "1.0",
      name: "local",
      variables: { baseUrl: "https://example.test" },
      variableMetadata: {
        apiToken: { type: "string", required: true, secret: true },
      },
    });
    expect(result).toMatchObject({
      ok: true,
      value: {
        variables: { baseUrl: "https://example.test" },
        variableMetadata: {
          apiToken: { secret: true },
        },
      },
    });
  });

  it("rejects plaintext values for secret metadata", () => {
    expect(validateEnvironment({
      schemaVersion: "1.0",
      name: "local",
      variables: { apiToken: "must-not-be-stored" },
      variableMetadata: {
        apiToken: { type: "string", required: false, secret: true },
      },
    })).toMatchObject({ ok: false });
  });

  it("resolves a secret once it is supplied only at runtime", () => {
    const result = resolveRequest(request, { apiToken: "runtime-secret" });
    expect(result).toMatchObject({
      ok: true,
      value: {
        url: "https://example.test/runtime-secret",
        headers: { "X-Token": "runtime-secret" },
      },
    });
  });

  it("reports a missing secret when runtime resolution has no value", () => {
    expect(resolveRequest(request, {})).toMatchObject({
      ok: false,
      missing: ["apiToken"],
    });
  });
});
