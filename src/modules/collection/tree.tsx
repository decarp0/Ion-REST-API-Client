import { useEffect, useMemo, useState } from "react";
import { useWorkspace } from "@/components/workspace-context";
import {
  SidebarGroup,
} from "@/components/ui/sidebar";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { CollectionTreeProvider } from "@/modules/collection/tree/context";
import { CollectionTreeBranch } from "@/modules/collection/tree/branch";
import { CollectionTreeFilters } from "@/modules/collection/tree/filters";
import { CollectionTreeToolbar } from "@/modules/collection/tree/toolbar";
import {
  buildCollectionTree,
  getChildLocation,
  mapSectionsByPath,
} from "@/modules/collection/tree/model";
import { loadExpandedSections, saveExpandedSections } from "@/modules/storage/selection-storage";

export function CollectionTree() {
  const {
    collection,
    visibleRequests,
    selectedId,
    query,
    methodFilter,
    setQuery,
    setMethodFilter,
    selectRequest,
    setActiveView,
    createRequest,
    deleteRequest,
    deleteSection,
    createSection,
    renameSection,
  } = useWorkspace();
  const [expandedState, setExpandedState] = useState(() => ({
    key: collection.id,
    paths: loadExpandedSections(localStorage, collection.id),
  }));
  const expandedKey = collection.id;

  useEffect(() => {
    if (expandedState.key !== expandedKey) {
      setExpandedState({
        key: expandedKey,
        paths: loadExpandedSections(localStorage, expandedKey),
      });
      return;
    }
    saveExpandedSections(localStorage, expandedKey, expandedState.paths);
  }, [expandedKey, expandedState]);

  const tree = useMemo(
    () => buildCollectionTree(visibleRequests, collection.sections),
    [collection.sections, visibleRequests],
  );
  const sectionByPath = useMemo(
    () => mapSectionsByPath(collection.sections ?? []),
    [collection.sections],
  );
  const branchActions = {
    selectRequest,
    setActiveView,
    createRequest,
    deleteRequest,
    deleteSection,
    createSection,
    renameSection,
  };

  return (
    <SidebarGroup>
      <Card className="border-0 bg-transparent shadow-none">
        <CardHeader className="hidden" />
        <CardContent className="p-0">
          <div className="flex flex-col gap-1">
            <CollectionTreeProvider
              value={{
                ...branchActions,
                selectedId,
                sectionByPath,
                expandedPaths: expandedState.paths,
                setExpandedPaths: (updater) =>
                  setExpandedState((current) => ({
                    ...current,
                    paths: updater(current.paths),
                  })),
              }}
            >
              {[...tree.children.entries()].map(([label, node]) => (
                <CollectionTreeBranch
                  key={label}
                  label={label}
                  node={node}
                  path={label}
                  location={getChildLocation({}, label)}
                />
              ))}
            </CollectionTreeProvider>
          </div>
        </CardContent>
      </Card>
    </SidebarGroup>
  );
}
