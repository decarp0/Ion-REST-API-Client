import { describe, expect, it } from "vitest";
import {
  normalizeBrowserCollectionPaths,
  parseEnvironment,
} from "../src/modules/collection/import";

describe("resource import pipeline", () => {
  it("removes the browser-selected directory root", () => {
    expect(
      normalizeBrowserCollectionPaths([
        { name: "collection.json", webkitRelativePath: "demo/collection.json" },
        { name: "health.json", webkitRelativePath: "demo/requests/health.json" },
      ]),
    ).toEqual(["collection.json", "requests/health.json"]);
  });

  it("returns validation errors without producing a resource", () => {
    expect(parseEnvironment("{broken")).toEqual({
      ok: false,
      errors: ["Environment is not valid JSON"],
    });
  });
});
