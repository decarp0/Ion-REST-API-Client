import { beforeEach, describe, expect, it, vi } from "vitest";

const fs = vi.hoisted(() => ({
  mkdir: vi.fn(),
  readDir: vi.fn(),
  readTextFile: vi.fn(),
  remove: vi.fn(),
  writeTextFile: vi.fn(),
}));

vi.mock("@tauri-apps/plugin-fs", () => fs);

import type { Collection, Environment } from "../src/domain";
import {
  deleteNativeCollectionEnvironment,
  deleteNativeCollectionRequest,
  loadNativeCollectionDirectory,
  saveNativeCollectionEnvironment,
  saveNativeCollectionRequest,
  saveNativeCollectionSection,
} from "../src/modules/collection/storage";

const environment: Environment = {
  schemaVersion: "1.0",
  name: "local",
  variables: { baseUrl: "https://example.test" },
};

const collection: Collection = {
  schemaVersion: "1.0",
  id: "demo",
  name: "Demo",
  requests: [{
    id: "request-1",
    name: "Health",
    method: "GET",
    path: "/health",
    body: { type: "none" },
    authentication: { mode: "none" },
  }],
  environments: [environment],
};

describe("native Collection storage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fs.remove.mockResolvedValue(undefined);
    fs.mkdir.mockResolvedValue(undefined);
    fs.writeTextFile.mockResolvedValue(undefined);
  });

  it("writes renamed Requests to the new path and removes the old path", async () => {
    const nextCollection = {
      ...collection,
      requests: [{ ...collection.requests[0], name: "Status" }],
    };

    const path = await saveNativeCollectionRequest(
      "/workspace",
      nextCollection,
      "request-1",
      collection,
    );

    expect(path).toBe("requests/Status.json");
    expect(fs.remove).toHaveBeenCalledWith("/workspace/requests/Health.json");
    expect(fs.writeTextFile).toHaveBeenCalledWith(
      "/workspace/requests/Status.json",
      expect.any(String),
    );
  });

  it("removes a renamed Environment file before saving its replacement", async () => {
    const nextEnvironment = { ...environment, name: "staging" };
    await saveNativeCollectionEnvironment(
      "/workspace",
      { ...collection, environments: [nextEnvironment] },
      nextEnvironment,
      environment,
    );

    expect(fs.remove).toHaveBeenCalledWith("/workspace/environments/local.json");
    expect(fs.writeTextFile).toHaveBeenCalledWith(
      "/workspace/environments/staging.json",
      expect.stringContaining('"name": "staging"'),
    );
  });

  it("still saves the manifest when the Environment file is already missing", async () => {
    fs.remove.mockRejectedValueOnce(new Error("No such file or directory"));

    await deleteNativeCollectionEnvironment(
      "/workspace",
      { ...collection, environments: [] },
      environment,
    );

    expect(fs.writeTextFile).toHaveBeenCalledWith(
      "/workspace/collection.json",
      expect.any(String),
    );
  });

  it("loads JSON files recursively while ignoring non-JSON files", async () => {
    fs.readDir.mockImplementation(async (directory: string) => {
      if (directory === "/workspace") {
        return [
          { name: "collection.json", isDirectory: false },
          { name: "requests", isDirectory: true },
          { name: "README.md", isDirectory: false },
        ];
      }
      return [{ name: "health.json", isDirectory: false }];
    });
    fs.readTextFile.mockImplementation(async (path: string) => path.endsWith("health.json") ? "{}" : "{}");

    await expect(loadNativeCollectionDirectory("/workspace")).resolves.toEqual([
      { path: "collection.json", content: "{}" },
      { path: "requests/health.json", content: "{}" },
    ]);
  });

  it("moves a renamed Section directory and updates the manifest", async () => {
    const previousSection = {
      name: "list",
      service: "billing",
      domain: "v1",
      resource: "invoices",
    };
    const nextSection = { ...previousSection, name: "browse" };

    await saveNativeCollectionSection(
      "/workspace",
      { ...collection, sections: [nextSection] },
      nextSection,
      previousSection,
    );

    expect(fs.mkdir).toHaveBeenCalledWith(
      "/workspace/requests/billing/v1/invoices/browse",
      { recursive: true },
    );
    expect(fs.remove).toHaveBeenCalledWith(
      "/workspace/requests/billing/v1/invoices/list",
      { recursive: true },
    );
    expect(fs.writeTextFile).toHaveBeenCalledWith(
      "/workspace/collection.json",
      expect.any(String),
    );
  });

  it("deletes a Request file before saving the updated manifest", async () => {
    await deleteNativeCollectionRequest(
      "/workspace",
      collection,
      "request-1",
      { ...collection, requests: [] },
    );

    expect(fs.remove).toHaveBeenCalledWith("/workspace/requests/Health.json");
    expect(fs.writeTextFile).toHaveBeenCalledWith(
      "/workspace/collection.json",
      expect.any(String),
    );
  });

  it("propagates unexpected Environment deletion errors", async () => {
    fs.remove.mockRejectedValueOnce(new Error("Permission denied"));

    await expect(deleteNativeCollectionEnvironment(
      "/workspace",
      { ...collection, environments: [] },
      environment,
    )).rejects.toThrow("Permission denied");
    expect(fs.writeTextFile).not.toHaveBeenCalled();
  });
});
