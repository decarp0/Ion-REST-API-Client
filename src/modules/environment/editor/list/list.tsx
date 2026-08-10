import type { Environment } from "@/domain";
import { GenericButton } from "@/components/generic-button";
import { GenericMiddleEllipsis } from "@/components/generic-middle-ellipsis";
import { Globe2Icon, PlusIcon } from "lucide-react";

interface EnvironmentListProps {
  environments: Environment[];
  activeName: string;
  createEnvironment: () => void;
  selectEnvironment: (name: string) => void;
}

export function List({
  environments,
  activeName,
  createEnvironment,
  selectEnvironment,
}: EnvironmentListProps) {
  return (
    <aside className="border-r border-slate-800 p-3">
      <div className="mb-3 flex items-center justify-between text-sm font-medium">
        Environments
        <GenericButton
          variant="ghost"
          icon={<PlusIcon />}
          className="h-7 w-7 p-0"
          aria-label="Create Environment"
          onClick={createEnvironment}
        />
      </div>
      <div className="grid gap-1">
        {environments.map((item) => (
          <GenericButton
            key={item.name}
            icon={<Globe2Icon />}
            variant={item.name === activeName ? "secondary" : "ghost"}
            className="min-w-0 justify-start"
            title={item.name}
            onClick={() => selectEnvironment(item.name)}
          >
            <GenericMiddleEllipsis value={item.name} />
          </GenericButton>
        ))}
      </div>
    </aside>
  );
}
