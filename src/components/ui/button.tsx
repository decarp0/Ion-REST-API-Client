import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "secondary" | "ghost";
}

export function Button({ className, type = "button", variant = "default", ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-md border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:pointer-events-none disabled:opacity-50",
        variant === "default" && "border-sky-500 bg-sky-600 text-white hover:bg-sky-500",
        variant === "secondary" && "border-slate-600 bg-slate-800 text-slate-100 hover:bg-slate-700",
        variant === "ghost" && "border-transparent bg-transparent text-slate-200 hover:bg-slate-800",
        className,
      )}
      type={type}
      {...props}
    />
  );
}
