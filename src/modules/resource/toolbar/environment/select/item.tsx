import { GenericDropdownMenu } from "@/components/generic-dropdown-menu";
import { ChevronDownIcon, Globe2Icon } from "lucide-react";

interface SelectEnvironmentItemProps {
  name?: string;
  environments: { name: string }[];
  selectEnvironment: (name: string) => void;
  compact?: boolean;
}

export function SelectEnvironmentItem({ name, environments, selectEnvironment, compact = false }: SelectEnvironmentItemProps) {
  return (
    <GenericDropdownMenu
      value={name ?? ""}
      onValueChange={selectEnvironment}
      trigger={
        <>
          <Globe2Icon />
          <span className="min-w-0 flex-1 truncate text-left" title={name}>
            {name ?? "Select Environment"}
          </span>
          <ChevronDownIcon />
        </>
      }
      containerClassName={compact ? "w-32" : "w-48"}
      triggerClassName={`flex w-full items-center justify-between gap-2 rounded-sm px-3 ${compact ? "py-1 text-xs" : "py-2 text-sm"} text-slate-200 outline-none hover:bg-slate-800`}
      contentClassName={`${compact ? "min-w-32" : "min-w-48"} border-slate-700 bg-slate-900 text-slate-100`}
      itemClassName="whitespace-nowrap focus:bg-slate-800 focus:text-slate-100"
      items={environments.map((item) => ({
        value: item.name,
        label: item.name,
        icon: <Globe2Icon />,
      }))}
    />
  );
}
