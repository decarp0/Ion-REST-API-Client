import type { RequestLocation } from "@/domain";
import { GenericButton } from "@/components/generic-button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { GenericDropdownMenu } from "@/components/generic-dropdown-menu";
import { GenericMiddleEllipsis } from "@/components/generic-middle-ellipsis";
import { requestMethodColor } from "@/lib/request-method";
import { ChevronRightIcon, FileIcon, FolderIcon, FolderPlusIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { getChildLocation, sectionForBranch, type CollectionTreeNode } from "@/modules/collection/tree/model";
import { useCollectionTree } from "@/modules/collection/tree/context";

interface CollectionTreeBranchProps {
  label: string;
  node: CollectionTreeNode;
  path: string;
  location: RequestLocation;
}

export function CollectionTreeBranch({
  label,
  node,
  path,
  location,
}: CollectionTreeBranchProps) {
  const {
    selectedId,
    sectionByPath,
    expandedPaths,
    setExpandedPaths,
    ...actions
  } = useCollectionTree();
  const open = expandedPaths.includes(path);
  const editableSection = sectionForBranch(
    location,
    label,
    node.section ?? sectionByPath.get(path),
  );
  return (
    <Collapsible
      open={open}
      onOpenChange={(nextOpen) =>
        setExpandedPaths((current) =>
          nextOpen
            ? current.includes(path) ? current : [...current, path]
            : current.filter((item) => item !== path),
        )
      }
    >
      <div className="min-w-0">
        <div className="relative">
          <CollapsibleTrigger asChild>
            <GenericButton disableShadow variant="ghost" className="group min-w-0 w-full justify-start gap-2 pr-10 transition-none hover:bg-accent hover:text-accent-foreground">
              <ChevronRightIcon className="size-4 shrink-0 transition-transform group-data-[state=open]:rotate-90" />
              <FolderIcon className="size-4 shrink-0" />
              <GenericMiddleEllipsis value={label} />
            </GenericButton>
          </CollapsibleTrigger>
          <GenericDropdownMenu
            value=""
            selection="action"
            onValueChange={(action) => {
              if (action === "request") actions.createRequest(location);
              if (action === "section") actions.createSection(location);
              if (action === "rename" && editableSection) actions.renameSection(editableSection);
              if (action === "delete" && editableSection) void actions.deleteSection(editableSection);
            }}
            trigger={<MoreHorizontalIcon />}
            containerClassName="absolute right-0 top-0.5 z-10"
            triggerClassName="h-7 w-7 p-0 text-slate-400 hover:text-slate-100"
            contentClassName="border-slate-700 bg-slate-900 text-slate-100"
            itemClassName="whitespace-nowrap focus:bg-slate-800 focus:text-slate-100"
            items={[
              { value: "request", label: "New Request", icon: <PlusIcon /> },
              { value: "section", label: "New Section", icon: <FolderPlusIcon /> },
              ...(editableSection
                ? [
                    { value: "rename", label: "Rename Section", icon: <PencilIcon /> },
                    { value: "delete", label: "Delete Section", icon: <Trash2Icon /> },
                  ]
                : []),
            ]}
          />
        </div>
        <CollapsibleContent className="ml-5 mt-1 space-y-1">
          {[...node.requests].sort((a, b) => a.name.localeCompare(b.name)).map((request) => (
            <div className="group relative flex min-w-0 items-center gap-1" key={request.id}>
              <GenericButton
                disableShadow
                variant={request.id === selectedId ? "secondary" : "ghost"}
                className="min-w-0 flex-1 justify-start gap-2 text-foreground"
                onClick={() => {
                  actions.setActiveView("request");
                  actions.selectRequest(request);
                }}
              >
                <FileIcon className="size-4 shrink-0" />
                <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${requestMethodColor(request.method)}`}>
                  {request.method.toUpperCase()}
                </span>
                <GenericMiddleEllipsis value={request.name} />
              </GenericButton>
              <GenericDropdownMenu
                value=""
                selection="action"
                onValueChange={(action) => {
                  if (action === "edit") {
                    actions.setActiveView("request");
                    actions.selectRequest(request);
                  }
                  if (action === "delete") void actions.deleteRequest(request);
                }}
                trigger={<MoreHorizontalIcon />}
                containerClassName="shrink-0"
                triggerClassName="h-7 w-7 shrink-0 p-0 text-slate-500 hover:text-slate-100"
                contentClassName="border-slate-700 bg-slate-900 text-slate-100"
                itemClassName="whitespace-nowrap focus:bg-slate-800 focus:text-slate-100"
                items={[
                  { value: "edit", label: "Edit Request", icon: <PencilIcon /> },
                  { value: "delete", label: "Delete Request", icon: <Trash2Icon /> },
                ]}
              />
            </div>
          ))}
          {[...node.children.entries()].map(([childLabel, child]) => (
            <CollectionTreeBranch
              key={`${path}/${childLabel}`}
              label={childLabel}
              node={child}
              path={`${path}/${childLabel}`}
              location={getChildLocation(location, childLabel)}
            />
          ))}
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}
