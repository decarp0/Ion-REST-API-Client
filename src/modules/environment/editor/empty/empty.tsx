import { GenericButton } from "@/components/generic-button";
import { PlusIcon } from "lucide-react";

export function Empty({ createEnvironment }: { createEnvironment: () => void }) {
  return (
    <section className="grid min-h-[600px] place-items-center rounded-lg border border-slate-800 bg-slate-900 p-5">
      <div className="grid gap-3 text-center">
        <p className="text-slate-400">This Collection has no Environment yet.</p>
        <GenericButton icon={<PlusIcon />} onClick={createEnvironment}>
          Create Environment
        </GenericButton>
      </div>
    </section>
  );
}
