import { GenericButton } from "@/components/generic-button";
import { ArrowLeftIcon } from "lucide-react";

export function Header({ backToRequest }: { backToRequest: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h2 className="text-lg font-semibold">Configure Environment</h2>
        <p className="text-sm text-slate-400">
          Use dotted paths such as <code>{"{{ my.env.target.value }}"}</code>.
        </p>
      </div>
      <GenericButton variant="secondary" icon={<ArrowLeftIcon />} onClick={backToRequest}>
        Back to Request
      </GenericButton>
    </div>
  );
}
