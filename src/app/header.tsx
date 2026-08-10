import { ResourceToolbar } from "@/modules/resource/toolbar/toolbar";

export function AppHeader() {
  return (
    <header className="flex shrink-0 items-center justify-between gap-3">
      <div>
        <p className="text-xs font-medium tracking-[.14em] text-emerald-400">REST CLIENT</p>
        <h1 className="text-3xl font-semibold">Request workspace</h1>
      </div>
      <ResourceToolbar />
    </header>
  );
}
