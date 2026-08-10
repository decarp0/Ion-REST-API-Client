import { describe, expect, it } from "vitest";
import type { Collection, Environment, RequestDefinition } from "../src/domain";
import {
  createRequest,
  deleteRequest,
  deleteSection,
  renameSection,
} from "../src/modules/collection/controller";
import {
  nextEnvironmentName,
  removeEnvironment,
  replaceEnvironment,
  upsertEnvironment,
  updateCollectionEnvironment,
} from "../src/modules/environment/environment-controller";

const request: RequestDefinition = {
  id: "request-1",
  name: "Request",
  service: "billing",
  domain: "v1",
  resource: "invoices",
  folder: "list",
  method: "GET",
  path: "/invoices",
  body: { type: "none" },
  authentication: { mode: "none" },
};

const collection: Collection = {
  schemaVersion: "1.0",
  id: "test",
  name: "Test",
  requests: [request],
  sections: [{ name: "list", service: "billing", domain: "v1", resource: "invoices" }],
};

describe("collection controller", () => {
  it("creates a request with a collision-free id", () => {
    const result = createRequest(collection, request);
    expect(result.request.id).toBe("request-2");
    expect(result.collection.requests).toHaveLength(2);
  });

  it("uses the requested location without creating placeholder hierarchy names", () => {
    const result = createRequest(collection, request, {
      service: "payments",
      domain: "public",
      resource: "refunds",
    });
    expect(result.request).toMatchObject({
      service: "payments",
      domain: "public",
      resource: "refunds",
    });
    expect(result.request.service).not.toBe("new-service");
  });

  it("deletes only the Request with the matching ID", () => {
    const otherRequest = { ...request, id: "request-2", name: "Other" };
    expect(deleteRequest({ ...collection, requests: [request, otherRequest] }, "request-1").requests)
      .toEqual([otherRequest]);
  });

  it("cascades section deletion through the request path", () => {
    const result = deleteSection(collection, collection.sections![0]);
    expect(result.removedRequests).toEqual([request]);
    expect(result.collection.requests).toEqual([]);
    expect(result.collection.sections).toEqual([]);
  });

  it("moves Requests and nested Sections when renaming a Section", () => {
    const renamed = renameSection(collection, collection.sections![0], "browse");
    expect(renamed.sections).toEqual([{
      name: "browse",
      service: "billing",
      domain: "v1",
      resource: "invoices",
    }]);
    expect(renamed.requests[0]).toMatchObject({
      service: "billing",
      domain: "v1",
      resource: "invoices",
      folder: "browse",
    });
  });
});

describe("environment controller", () => {
  const environment: Environment = {
    schemaVersion: "1.0",
    name: "dev",
    variables: { baseUrl: "https://example.test" },
  };

  it("chooses the next available default name", () => {
    expect(nextEnvironmentName([
      { ...environment, name: "environment-1" },
      { ...environment, name: "environment-3" },
    ])).toBe("environment-2");
  });

  it("replaces an environment in collection state", () => {
    const result = updateCollectionEnvironment(
      { ...collection, environments: [environment] },
      { ...environment, variables: { baseUrl: "updated" } },
    );
    expect(result.environments?.[0].variables.baseUrl).toBe("updated");
  });

  it("replaces a renamed Environment without leaving the old name", () => {
    const result = replaceEnvironment(
      [environment, { ...environment, name: "staging" }],
      { ...environment, name: "qa" },
      "dev",
    );
    expect(result.map((item) => item.name)).toEqual(["qa", "staging"]);
  });

  it("removes only the selected Environment", () => {
    expect(removeEnvironment(
      [environment, { ...environment, name: "staging" }],
      "dev",
    )).toEqual([{ ...environment, name: "staging" }]);
  });

  it("upserts an Environment without retaining the previous version", () => {
    expect(upsertEnvironment(
      [environment, { ...environment, name: "staging" }],
      { ...environment, name: "dev", variables: { baseUrl: "https://updated.test" } },
    )).toEqual([
      { ...environment, name: "staging" },
      { ...environment, name: "dev", variables: { baseUrl: "https://updated.test" } },
    ]);
  });
});
