export const SELECTION_STORAGE_KEY = "rest-client.selection";
export const EXPANDED_SECTIONS_STORAGE_PREFIX = "rest-client.expanded-sections.";

export interface StoredSelection {
  collectionId?: string;
  collectionSource?: string;
  environmentSource?: string;
  environmentName?: string;
  selectedRequestId?: string;
}

export type SelectionLoadResult =
  | { ok: true; value?: StoredSelection }
  | { ok: false; reason: "invalid" };

export type SelectionRestore =
  | {
      kind: "native";
      collectionSource: string;
      environmentName?: string;
      selectedRequestId?: string;
    }
  | { kind: "browser"; selection: StoredSelection }
  | { kind: "clear-relative-native-path" }
  | { kind: "none" };

function isStoredSelection(value: unknown): value is StoredSelection {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  return Object.entries(value).every(
    ([key, item]) =>
      ["collectionId", "collectionSource", "environmentSource", "environmentName", "selectedRequestId"].includes(key) &&
      (item === undefined || typeof item === "string"),
  );
}

export function loadSelection(storage: Storage): SelectionLoadResult {
  const saved = storage.getItem(SELECTION_STORAGE_KEY);
  if (!saved) return { ok: true };
  try {
    const parsed: unknown = JSON.parse(saved);
    return isStoredSelection(parsed)
      ? { ok: true, value: parsed }
      : { ok: false, reason: "invalid" };
  } catch {
    return { ok: false, reason: "invalid" };
  }
}

export function saveSelection(
  storage: Storage,
  selection: StoredSelection,
): void {
  storage.setItem(SELECTION_STORAGE_KEY, JSON.stringify(selection));
}

export function clearSelection(storage: Storage): void {
  storage.removeItem(SELECTION_STORAGE_KEY);
}

export function loadExpandedSections(storage: Storage, collectionId: string): string[] {
  const saved = storage.getItem(`${EXPANDED_SECTIONS_STORAGE_PREFIX}${collectionId}`);
  if (!saved) return [];
  try {
    const parsed: unknown = JSON.parse(saved);
    return Array.isArray(parsed) && parsed.every((item) => typeof item === "string")
      ? parsed
      : [];
  } catch {
    return [];
  }
}

export function saveExpandedSections(
  storage: Storage,
  collectionId: string,
  paths: string[],
): void {
  storage.setItem(
    `${EXPANDED_SECTIONS_STORAGE_PREFIX}${collectionId}`,
    JSON.stringify(paths),
  );
}

export function selectionRestorePolicy(
  selection: StoredSelection | undefined,
  isTauri: boolean,
): SelectionRestore {
  if (!selection) return { kind: "none" };
  if (!selection.collectionSource) {
    return { kind: "browser", selection };
  }
  if (isTauri) {
    return isAbsolutePath(selection.collectionSource)
      ? {
          kind: "native",
          collectionSource: selection.collectionSource,
          environmentName: selection.environmentName,
          selectedRequestId: selection.selectedRequestId,
        }
      : { kind: "clear-relative-native-path" };
  }
  return { kind: "browser", selection };
}

export function isAbsolutePath(value: string): boolean {
  return value.startsWith("/") || /^[A-Za-z]:[\\/]/.test(value);
}
