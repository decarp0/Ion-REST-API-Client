import { describe, expect, it } from "vitest";
import {
  Collection,
  normalizeJsonText,
  nestEnvironmentValues,
  resolveRequest,
  validateCollection,
  validateEnvironment,
} from "../src/domain";

const collection: Collection = {
  schemaVersion: "1.0",
  id: "demo",
  name: "Demo",
  requests: [
    {
      id: "get-station",
      name: "Get station",
      service: "charging",
      domain: "stations",
      resource: "station",
      method: "GET",
      path: "{{operationBaseUrl}}/stations/{stationId}",
      pathParameters: [{ name: "stationId", required: true }],
      queryParameters: [{ name: "include", required: false, value: "status" }],
      headers: [{ name: "Accept", value: "application/json" }],
      body: { type: "none" },
      authentication: { mode: "none" },
    },
  ],
};

describe("Collection and Environment schemas", () => {
  it("normalizes typographic JSON quotes before parsing", () => {
    expect(JSON.parse(normalizeJsonText("{“baseUrl”: “http://localhost”}"))).toEqual({
      baseUrl: "http://localhost",
    });

  });

  it("accepts environment placeholders in JSON bodies", () => {
    const result = validateCollection({
      ...collection,
      requests: [{
        ...collection.requests[0],
        body: {
          type: "json",
          content: '{"count": {{count}}, "enabled": {{enabled}}}',
        },
      }],
    });

    expect(result.ok).toBe(true);
  });

  it("accepts a valid Collection and rejects duplicate Request IDs", () => {
    expect(validateCollection(collection)).toEqual({ ok: true, value: collection });
    expect(
      validateCollection({ ...collection, requests: [...collection.requests, collection.requests[0]] }),
    ).toMatchObject({ ok: false });
    expect(validateCollection({
      ...collection,
      requests: [{ ...collection.requests[0], body: { type: "json", content: "{bad" } }],
    })).toMatchObject({ ok: false });
  });

  it("accepts only supported Environment stages", () => {
    const environment = {
      schemaVersion: "1.0",
      name: "local",
      stage: "local",
      variables: { operationBaseUrl: "http://localhost:8080" },
    };
    expect(validateEnvironment(environment)).toEqual({ ok: true, value: environment });
    expect(validateEnvironment({ ...environment, stage: "prod" })).toMatchObject({ ok: false });
    expect(validateEnvironment({
      ...environment,
      variableMetadata: {
        apiToken: { type: "string", required: true, secretRef: true },
      },
    })).toMatchObject({ ok: true });
    expect(validateEnvironment({
      ...environment,
      variables: { ...environment.variables, apiToken: "do-not-store" },
      variableMetadata: {
        apiToken: { type: "string", required: true, secretRef: true },
      },
    })).toMatchObject({ ok: false });
    expect(validateEnvironment({
      ...environment,
      variableMetadata: {
        apiToken: { type: "string", required: true, secret: true },
      },
    })).toMatchObject({ ok: true });
  });

  it("flattens nested Environment variables and overrides on validation", () => {
    const result = validateEnvironment({
      schemaVersion: "1.0",
      name: "local",
      variables: { service: { url: "https://example.test", retries: 3 } },
      overrides: { service: { url: "https://staging.test" } },
    });
    expect(result).toEqual({
      ok: true,
      value: expect.objectContaining({
        variables: {
          "service.url": "https://example.test",
          "service.retries": "3",
        },
        overrides: { "service.url": "https://staging.test" },
      }),
    });

  });

  it("nests dotted environment keys for JSON serialization", () => {
    expect(nestEnvironmentValues({
      "evra.baseUrl": "http://localhost:8080",
      "evra.api.version": "v1",
    })).toEqual({
      evra: {
        baseUrl: "http://localhost:8080",
        api: { version: "v1" },
      },
    });
  });
});

describe("Request resolution", () => {
  it("resolves path and query values and reports missing variables", () => {
    const result = resolveRequest(collection.requests[0], {
      operationBaseUrl: "http://localhost:8080",
      stationId: "abc 123",
    });

    expect(result).toMatchObject({
      ok: true,
      url: "http://localhost:8080/stations/abc%20123?include=status",
    });

    expect(resolveRequest(collection.requests[0], { stationId: "abc" })).toMatchObject({
      ok: false,
      missing: ["operationBaseUrl"],
    });

  });

  it("resolves a single-brace path placeholder from its active parameter", () => {
    const result = resolveRequest({
      id: "example",
      name: "Example",
      method: "GET",
      path: "https://example.com/{id}",
      pathParameters: [{ name: "id", required: false, active: true, value: "asdfasdf" }],
      body: { type: "none" },
      authentication: { mode: "none" },
    }, {});

    expect(result).toMatchObject({
      ok: true,
      value: { url: "https://example.com/asdfasdf" },
    });

  });

  it("omits inactive path and query parameters without reporting them missing", () => {
    const result = resolveRequest({
      ...collection.requests[0],
      path: "https://example.com/{id}",
      pathParameters: [{ name: "id", required: true, active: false }],
      queryParameters: [{ name: "filter", required: true, active: false }],
    }, {});
    expect(result).toMatchObject({
      ok: true,
      value: { url: "https://example.com/" },
    });
  });

  it("does not treat JSON object braces as unresolved variables", () => {
    const result = resolveRequest({
      id: "create-station",
      name: "Create station",
      method: "POST",
      path: "https://example.com/stations",
      body: {
        type: "json",
        content: '{ "capabilities": ["CHARGING_PROFILE_CAPABLE"], "evses": [{}] }',
      },
      authentication: { mode: "none" },
    }, {});

    expect(result).toMatchObject({
      ok: true,
      value: {
        body: '{ "capabilities": ["CHARGING_PROFILE_CAPABLE"], "evses": [{}] }',
      },
    });
  });

  it("blocks Requests with unsupported authentication requirements", () => {
    expect(resolveRequest(
      { ...collection.requests[0], authentication: { mode: "basic" } },
      { operationBaseUrl: "http://localhost:8080" },
    )).toMatchObject({ ok: false, errors: expect.arrayContaining(["Only bearer token authentication is supported"]) });
  });

  it("adds a bearer token authorization header", () => {
    const result = resolveRequest(
      { ...collection.requests[0], path: "https://example.com/resource", pathParameters: [], authentication: { mode: "bearer", token: "{{token}}" } },
      { token: "secret" },
    );

    expect(result).toMatchObject({
      ok: true,
      value: { headers: { Authorization: "Bearer secret" } },
    });
  });

  it("omits inactive headers from resolved requests", () => {
    const result = resolveRequest(
      {
        ...collection.requests[0],
        path: "https://example.com/resource",
        pathParameters: [],
        headers: [
          { name: "Accept", value: "application/json", active: true },
          { name: "X-Debug", value: "true", active: false },
        ],
      },
      {},
    );

    expect(result).toMatchObject({
      ok: true,
      value: { headers: { Accept: "application/json" } },
    });
  });
});
