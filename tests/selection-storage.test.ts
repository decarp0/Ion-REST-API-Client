import { describe, expect, it } from "vitest";
import {
  clearSelection,
  loadExpandedSections,
  loadSelection,
  saveExpandedSections,
  saveSelection,
  selectionRestorePolicy,
  SELECTION_STORAGE_KEY,
} from "../src/modules/storage/selection-storage";

function storage(): Storage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
    clear: () => values.clear(),
    key: (index) => [...values.keys()][index] ?? null,
    get length() {
      return values.size;
    },
  };
}

describe("selection storage", () => {
  it("round-trips a validated selection and owns its key", () => {
    const state = storage();
    saveSelection(state, { collectionSource: "/workspace", environmentName: "local" });
    expect(state.getItem(SELECTION_STORAGE_KEY)).toContain("/workspace");
    expect(loadSelection(state)).toEqual({
      ok: true,
      value: { collectionSource: "/workspace", environmentName: "local" },
    });
  });

  it("rejects malformed selections and clears them", () => {
    const state = storage();
    state.setItem(SELECTION_STORAGE_KEY, JSON.stringify({ collectionSource: 42 }));
    expect(loadSelection(state)).toEqual({ ok: false, reason: "invalid" });
    clearSelection(state);
    expect(loadSelection(state)).toEqual({ ok: true });
  });

  it("keeps native path policy separate from browser restoration", () => {
    const selection = { collectionSource: "relative/collection", environmentName: "local" };
    expect(selectionRestorePolicy(selection, true)).toEqual({
      kind: "clear-relative-native-path",
    });
    expect(selectionRestorePolicy(selection, false)).toEqual({
      kind: "browser",
      selection,
    });
  });

  it("restores the saved Request ID for an absolute native Collection", () => {
    expect(selectionRestorePolicy({
      collectionSource: "/workspace",
      environmentName: "local",
      selectedRequestId: "request-2",
    }, true)).toEqual({
      kind: "native",
      collectionSource: "/workspace",
      environmentName: "local",
      selectedRequestId: "request-2",
    });
  });

  it("persists the active request and expanded sections", () => {
    const state = storage();
    saveSelection(state, { collectionSource: "/workspace", selectedRequestId: "request-2" });
    saveExpandedSections(state, "collection-1", ["billing", "billing/v1"]);
    expect(loadSelection(state)).toMatchObject({
      ok: true,
      value: { selectedRequestId: "request-2" },
    });
    expect(loadExpandedSections(state, "collection-1")).toEqual(["billing", "billing/v1"]);
  });
});
