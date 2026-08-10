import { useCallback, useEffect, useState, type PointerEvent as ReactPointerEvent } from "react";
import { loadPanelLayout, savePanelLayout, type PanelLayout } from "@/modules/storage/layout-storage";

const MIN_RIGHT = 320;
const MAX_RIGHT = 700;

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

export function usePanelLayout() {
  const [layout, setLayout] = useState<PanelLayout>(() => loadPanelLayout(localStorage));

  useEffect(() => {
    savePanelLayout(localStorage, layout);
  }, [layout]);

  const startResize = useCallback((_side: "right", event: ReactPointerEvent) => {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = layout.rightWidth;
    const onMove = (moveEvent: globalThis.PointerEvent) => {
      const delta = moveEvent.clientX - startX;
      setLayout((current) => ({
        ...current,
        rightWidth: clamp(startWidth - delta, MIN_RIGHT, MAX_RIGHT),
      }));
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }, [layout]);

  return { layout, startResize };
}
