import { describe, expect, it } from "vitest";
import {
  initialWorkspaceState,
  workspaceReducer,
} from "../src/app/workspace-store";

describe("workspaceReducer", () => {
  it("starts without a collection or environment", () => {
    expect(initialWorkspaceState.collection.id).toBe("");
    expect(initialWorkspaceState.environment).toBeUndefined();
    expect(initialWorkspaceState.selectedId).toBe("");
  });

  it("replaces fields and supports functional updates", () => {
    const withMessage = workspaceReducer(initialWorkspaceState, {
      type: "set", field: "message", value: "Saved",
    });
    const withQuery = workspaceReducer(withMessage, {
      type: "set", field: "query", value: (current) => `${current}health`,
    });
    const withBusy = workspaceReducer(withQuery, {
      type: "set", field: "busy", value: true,
    });
    expect(withBusy.message).toBe("Saved");
    expect(withBusy.query).toBe("health");
    expect(withBusy.busy).toBe(true);
    expect(withBusy.collection).toBe(initialWorkspaceState.collection);
  });
});
