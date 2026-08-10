export const LAYOUT_STORAGE_KEY = "rest-client.layout";

export interface PanelLayout {
  rightWidth: number;
}

const DEFAULT_LAYOUT: PanelLayout = { rightWidth: 420 };

function isPanelLayout(value: unknown): value is PanelLayout {
  return typeof value === "object"
    && value !== null
    && typeof (value as PanelLayout).rightWidth === "number";
}

export function loadPanelLayout(storage: Storage): PanelLayout {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(LAYOUT_STORAGE_KEY) ?? "");
    return isPanelLayout(parsed) ? parsed : DEFAULT_LAYOUT;
  } catch {
    return DEFAULT_LAYOUT;
  }
}

export function savePanelLayout(storage: Storage, layout: PanelLayout): void {
  storage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(layout));
}
