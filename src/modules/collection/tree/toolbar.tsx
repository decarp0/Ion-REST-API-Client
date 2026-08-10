import { GenericDropdownMenu } from "@/components/generic-dropdown-menu";
import { FolderPlusIcon, PlusIcon } from "lucide-react";

interface CollectionTreeToolbarProps {
  requestCount: number;
  createRequest: () => void;
  createSection: () => void;
}

export function CollectionTreeToolbar({
  requestCount,
  createRequest,
  createSection,
}: CollectionTreeToolbarProps) {
  return (
    <div className="flex items-center gap-2 text-xs text-slate-400">
      <span>{requestCount}</span>
      <GenericDropdownMenu
        value=""
        selection="action"
        onValueChange={(action) => {
          if (action === "request") createRequest();
          if (action === "section") createSection();
        }}
        trigger={<PlusIcon />}
        triggerClassName="h-7 w-7 p-0 text-slate-400 hover:text-slate-100"
        contentClassName="border-slate-700 bg-slate-900 text-slate-100"
        itemClassName="whitespace-nowrap focus:bg-slate-800 focus:text-slate-100"
        items={[
          { value: "request", label: "New Request", icon: <PlusIcon /> },
          { value: "section", label: "New Section", icon: <FolderPlusIcon /> },
        ]}
      />
    </div>
  );
}
