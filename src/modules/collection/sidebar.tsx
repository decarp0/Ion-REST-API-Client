import {
  Sidebar,
  SidebarContent,
  SidebarGroupLabel,
  SidebarHeader,
} from "@/components/ui/sidebar";
import { useWorkspace } from "@/components/workspace-context";
import { CollectionTreeFilters } from "@/modules/collection/tree/filters";
import { CollectionTreeToolbar } from "@/modules/collection/tree/toolbar";
import { CollectionTree } from "@/modules/collection/tree";

export function CollectionSidebar() {
  const {
    collection,
    visibleRequests,
    query,
    methodFilter,
    setQuery,
    setMethodFilter,
    createRequest,
    createSection,
  } = useWorkspace();

  return (
    <Sidebar>
      <SidebarHeader>
        <strong>Requests</strong>
      </SidebarHeader>
      <SidebarContent>
        <CollectionTreeFilters
          collection={collection}
          query={query}
          methodFilter={methodFilter}
          setQuery={setQuery}
          setMethodFilter={setMethodFilter}
        />
        <SidebarGroupLabel className="flex items-center justify-between gap-2">
          <span>{collection.name}</span>
          <CollectionTreeToolbar
            requestCount={visibleRequests.length}
            createRequest={createRequest}
            createSection={createSection}
          />
        </SidebarGroupLabel>
        <CollectionTree />
      </SidebarContent>
    </Sidebar>
  );
}
