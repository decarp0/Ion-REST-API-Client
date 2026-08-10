import { describe, expect, it } from "vitest";
import { createServer } from "node:http";
import {
  ClientState,
  collectionFiles,
  exportCurl,
  exportCollectionArchive,
  executeRequest,
  fetchTransport,
  formatResponse,
  importCollection,
  importCollectionArchive,
  importCollectionFiles,
  importEnvironment,
  reloadCollection,
  selectResources,
  storageSnapshot,
} from "../src/application";
import { Collection, Environment } from "../src/domain";

const collection: Collection = {
  schemaVersion: "1.0",
  id: "demo",
  name: "Demo",
  requests: [{
    id: "health",
    name: "Health",
    method: "GET",
    path: "{{baseUrl}}/health",
    body: { type: "none" },
    authentication: { mode: "none" },
  }],
};

const environment: Environment = {
  schemaVersion: "1.0",
  name: "local",
  stage: "local",
  variables: { baseUrl: "http://localhost:8080" },
};

describe("resource import and active selection", () => {
  it("keeps Collection and Environment imports independent", () => {
    const collection = importCollection(JSON.stringify({
      schemaVersion: "1.0",
      id: "demo",
      name: "Demo",
      requests: [],
    }));
    const environment = importEnvironment(JSON.stringify({
      schemaVersion: "1.0",
      name: "local",
      stage: "local",
      variables: {},
    }));

    expect(collection.ok).toBe(true);
    expect(environment.ok).toBe(true);
    const state = selectResources(
      new ClientState(),
      collection.ok ? collection.value : undefined,
      environment.ok ? environment.value : undefined,
    );
    expect(state.activeCollection?.id).toBe("demo");
    expect(state.activeEnvironment?.name).toBe("local");
  });

  it("does not replace a valid resource with malformed input", () => {
    const first = importCollection(JSON.stringify({
      schemaVersion: "1.0",
      id: "demo",
      name: "Demo",
      requests: [],
    }));
    const state = selectResources(new ClientState(), first.ok ? first.value : undefined, undefined);
    const malformed = importCollection("{broken");
    expect(malformed.ok).toBe(false);
    expect(state.activeCollection?.id).toBe("demo");
  });

  it("preserves the last valid Collection when Reload fails", () => {
    const state = selectResources(new ClientState(), collection, environment);
    const result = reloadCollection(state, "{bad json");
    expect(result.ok).toBe(false);
    expect(state.activeCollection?.id).toBe("demo");
  });

  it("stores only source references and active selections", () => {
    const state = selectResources(new ClientState(), collection, environment);
    state.collectionSource = "/tmp/collection";
    state.environmentSource = "/tmp/local.json";
    expect(storageSnapshot(state)).toEqual({
      collectionSource: "/tmp/collection",
      environmentSource: "/tmp/local.json",
      collectionId: "demo",
      environmentName: "local",
    });
  });

  it("generates a safe curl command from a resolved Request", () => {
    expect(exportCurl(collection.requests[0], environment)).toBe(
      "curl -X GET 'http://localhost:8080/health'",
    );
  });

  it("redacts authentication headers from generated curl", () => {
    const request = {
      ...collection.requests[0],
      headers: [
        { name: "Authorization", value: "Bearer should-not-leak" },
        { name: "X-API-Key", value: "also-secret" },
        { name: "Accept", value: "application/json" },
      ],
      authentication: { mode: "none" as const },
    };
    const curl = exportCurl(request, environment);
    expect(curl).toContain("Authorization: <redacted>");
    expect(curl).toContain("X-API-Key: <redacted>");
    expect(curl).toContain("Accept: application/json");
    expect(curl).not.toContain("should-not-leak");
    expect(curl).not.toContain("also-secret");
  });

  it("masks secure environment variables in generated curl", () => {
    const request = {
      ...collection.requests[0],
      path: "{{baseUrl}}/users/{{test-secret}}",
      body: { type: "json" as const, content: '{"token":"{{test-secret}}"}' },
      headers: [{ name: "X-Test", value: "{{test-secret}}" }],
    };
    const secureEnvironment = {
      ...environment,
      variableMetadata: {
        "test-secret": { type: "string" as const, required: false, secret: true },
      },
    };
    const curl = exportCurl(request, secureEnvironment);
    expect(curl).toContain("******");
    expect(curl).not.toContain("test-secret");
  });

  it("round-trips a Collection as a manifest plus individual Request files", () => {
    const files = collectionFiles({
      ...collection,
      requests: [{
        ...collection.requests[0],
        service: "orders",
        domain: "public",
        resource: "health",
        folder: "read",
      }],
    });

    expect(files.map((file) => file.path)).toEqual([
      "collection.json",
      "requests/orders/public/health/read/Health.json",
    ]);
    const result = importCollectionFiles(files);
    expect(result).toEqual({
      ok: true,
      value: expect.objectContaining({ id: "demo", requests: [expect.objectContaining({ id: "health" })] }),
    });
  });

  it("disambiguates duplicate Request filenames using stable IDs", () => {
    const files = collectionFiles({
      ...collection,
      requests: [
        collection.requests[0],
        { ...collection.requests[0], id: "health-2" },
      ],
    });
    expect(files.map((file) => file.path)).toEqual([
      "collection.json",
      "requests/Health.json",
      "requests/health-2-2.json",
    ]);
  });

  it("rejects a manifest that references a missing Request file", () => {
    const result = importCollectionFiles([{
      path: "collection.json",
      content: JSON.stringify({
        schemaVersion: "1.0",
        id: "demo",
        name: "Demo",
        requests: [{ id: "health", file: "requests/health.json" }],
      }),
    }]);
    expect(result).toEqual({ ok: false, errors: ["Request file is missing: requests/health.json"] });
  });

  it("rejects unsafe Request paths from a Collection manifest", () => {
    const result = importCollectionFiles([{
      path: "collection.json",
      content: JSON.stringify({
        schemaVersion: "1.0",
        id: "demo",
        name: "Demo",
        requests: [{ id: "health", file: "../health.json" }],
      }),
    }]);
    expect(result).toEqual({
      ok: false,
      errors: ["Collection manifest request health has an invalid file path"],
    });
  });

  it("rejects a Request file whose ID differs from the manifest", () => {
    const result = importCollectionFiles([
      {
        path: "collection.json",
        content: JSON.stringify({
          schemaVersion: "1.0",
          id: "demo",
          name: "Demo",
          requests: [{ id: "health", file: "requests/health.json" }],
        }),
      },
      {
        path: "requests/health.json",
        content: JSON.stringify({ ...collection.requests[0], id: "other" }),
      },
    ]);
    expect(result).toEqual({
      ok: false,
      errors: ["Request file requests/health.json id does not match the manifest"],
    });
  });

  it("round-trips the file-backed Collection ZIP format", async () => {
    const archive = await exportCollectionArchive(collection);
    const result = await importCollectionArchive(await archive.arrayBuffer());
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.requests[0].path).toBe("{{baseUrl}}/health");
  });

  it("formats JSON responses while preserving raw responses", () => {
    expect(formatResponse('{"ok":true}')).toEqual({
      formatted: '{\n  "ok": true\n}',
      raw: '{"ok":true}',
    });
    expect(formatResponse("not json")).toEqual({
      formatted: "not json",
      raw: "not json",
    });
  });

  it("executes a resolved Request through the transport seam", async () => {
    const calls: string[] = [];
    const result = await executeRequest(collection.requests[0], environment, {
      send: async (request) => {
        calls.push(`${request.method} ${request.url}`);
        return { status: 200, statusText: "OK", headers: { "content-type": "application/json" }, body: '{"ok":true}' };
      },
    });
    expect(calls).toEqual(["GET http://localhost:8080/health"]);
    expect(result).toMatchObject({ status: 200, body: '{"ok":true}' });
  });

  it("executes against a local mock HTTP server", async () => {
    const server = createServer((request, response) => {
      expect(request.method).toBe("GET");
      response.setHeader("content-type", "application/json");
      response.end('{"healthy":true}');
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Mock server did not bind to a port");
    try {
      const result = await executeRequest(
        collection.requests[0],
        { ...environment, variables: { baseUrl: `http://127.0.0.1:${address.port}` } },
        fetchTransport,
      );
      expect(result).toMatchObject({ status: 200, body: '{"healthy":true}' });
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
  });
});
