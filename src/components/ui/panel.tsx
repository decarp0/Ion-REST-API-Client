import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Panel({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <section className={cn("flex min-h-[600px] min-w-0 max-w-full flex-col gap-4 rounded-lg border border-slate-800 bg-slate-900 p-4", className)} {...props} />;
}

export function PanelHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex items-center justify-between text-slate-200", className)} {...props} />;
}

export function CodeBlock({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <pre className={cn("min-h-44 overflow-auto rounded-md bg-slate-950 p-3 text-xs text-slate-300", className)} {...props} />;
}
