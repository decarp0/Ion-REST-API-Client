import { useEffect, useRef, useState, type HTMLAttributes, type PointerEvent as ReactPointerEvent } from "react";
import * as CollapsiblePrimitive from "@radix-ui/react-collapsible";
import { cn } from "@/lib/utils";

export function SidebarProvider({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex min-h-0 w-full", className)} {...props} />;
}

export function Sidebar({ className, children, style, ...props }: HTMLAttributes<HTMLElement>) {
  const [width, setWidth] = useState(256);
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef<{ pointerX: number; width: number }>(undefined);

  useEffect(() => {
    if (!isDragging) return;

    const handlePointerMove = (event: PointerEvent) => {
      if (!dragStart.current) return;
      setWidth(Math.min(480, Math.max(192, dragStart.current.width + event.clientX - dragStart.current.pointerX)));
    };
    const handlePointerUp = () => {
      dragStart.current = undefined;
      setIsDragging(false);
      document.body.style.removeProperty("cursor");
      document.body.style.removeProperty("user-select");
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      document.body.style.removeProperty("cursor");
      document.body.style.removeProperty("user-select");
    };
  }, [isDragging]);

  const startDragging = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    dragStart.current = { pointerX: event.clientX, width };
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
  };

  return (
    <aside
      className={cn("relative flex h-full min-h-0 shrink-0 flex-col border-r border-slate-800 bg-slate-950 text-slate-100", className)}
      style={{ ...style, width }}
      {...props}
    >
      {children}
      <SidebarRail onPointerDown={startDragging} />
    </aside>
  );
}

export function SidebarRail({ className, ...props }: HTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label="Resize sidebar"
      title="Resize sidebar"
      className={cn("absolute inset-y-0 -right-1 z-10 w-2 cursor-col-resize bg-transparent transition-colors hover:bg-slate-700/60", className)}
      {...props}
    />
  );
}

export function SidebarHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex items-center justify-between gap-2 border-b border-slate-800 p-3", className)} {...props} />;
}

export function SidebarContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex min-h-0 flex-1 flex-col gap-4 overflow-auto p-3", className)} {...props} />;
}

export function SidebarGroup({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <section className={cn("flex min-w-0 flex-col gap-2", className)} {...props} />;
}

export function SidebarGroupLabel({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-2 text-xs font-medium uppercase tracking-wide text-slate-400", className)} {...props} />;
}

export function SidebarMenu({ className, ...props }: HTMLAttributes<HTMLUListElement>) {
  return <ul className={cn("flex min-w-0 flex-col gap-1", className)} {...props} />;
}

export function SidebarMenuItem({ className, ...props }: HTMLAttributes<HTMLLIElement>) {
  return <li className={cn("group/menu-item relative min-w-0", className)} {...props} />;
}

export function SidebarMenuButton({ className, ...props }: HTMLAttributes<HTMLButtonElement>) {
  return <button className={cn("flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-slate-300 outline-none hover:bg-slate-800 hover:text-slate-100 focus-visible:ring-2 focus-visible:ring-emerald-400", className)} {...props} />;
}

export function SidebarMenuAction({ className, ...props }: HTMLAttributes<HTMLDetailsElement>) {
  return <details className={cn("absolute right-1 top-0.5", className)} {...props} />;
}

export const SidebarCollapsible = CollapsiblePrimitive.Root;
export const SidebarCollapsibleTrigger = CollapsiblePrimitive.Trigger;
export const SidebarCollapsibleContent = CollapsiblePrimitive.Content;
