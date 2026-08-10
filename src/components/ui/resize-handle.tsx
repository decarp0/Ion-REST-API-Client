import type { PointerEvent } from "react";

interface ResizeHandleProps {
  label: string;
  onPointerDown: (event: PointerEvent<HTMLDivElement>) => void;
}

export function ResizeHandle({ label, onPointerDown }: ResizeHandleProps) {
  return (
    <div
      role="separator"
      aria-label={label}
      aria-orientation="vertical"
      className="group flex w-2 cursor-col-resize touch-none items-stretch justify-center"
      onPointerDown={onPointerDown}
    >
      <span className="w-px bg-slate-800 transition-colors group-hover:bg-emerald-400" />
    </div>
  );
}
