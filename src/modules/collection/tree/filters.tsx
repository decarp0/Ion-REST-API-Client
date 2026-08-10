import type { Collection } from "@/domain";
import { SuggestionInput } from "@/components/suggestion-input";
import { GenericDropdownMenu } from "@/components/generic-dropdown-menu";
import { ListFilterIcon } from "lucide-react";
import { requestMethodColor } from "@/lib/request-method";

function MethodBadge({ method }: { method: string }) {
  return (
    <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${requestMethodColor(method)}`}>
      {method.toUpperCase()}
    </span>
  );
}

interface CollectionTreeFiltersProps {
  collection: Collection;
  query: string;
  methodFilter: string;
  setQuery: (value: string) => void;
  setMethodFilter: (value: string) => void;
}

export function CollectionTreeFilters({
  collection,
  query,
  methodFilter,
  setQuery,
  setMethodFilter,
}: CollectionTreeFiltersProps) {
  const methods = [...new Set(
    collection.requests.map((request) => request.method.toUpperCase()),
  )].sort();

  return (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <SuggestionInput
          className="h-8 text-xs"
          aria-label="Search Requests"
          placeholder="Search Requests"
          suggestionListClassName="!w-[calc(100%+6.5rem)]"
          suggestions={collection.requests.map((request) => request.name)}
          value={query}
          onChange={setQuery}
          renderSuggestion={(name) => {
            const request = collection.requests.find((item) => item.name === name);
            return (
              <span className="flex items-center gap-2">
                {methodFilter === "all" && request && <MethodBadge method={request.method} />}
                <span className="truncate">{name}</span>
              </span>
            );
          }}
        />
      </div>
      <span className="sr-only">
        Filter by method
      </span>
      <GenericDropdownMenu
        value={methodFilter}
        onValueChange={setMethodFilter}
        items={[
          { value: "all", label: "All", icon: <ListFilterIcon className="size-3.5" /> },
          ...methods.map((method) => ({
            value: method,
            label: <MethodBadge method={method} />,
          })),
        ]}
        trigger={methodFilter === "all"
          ? <><ListFilterIcon className="size-3.5" />All</>
          : <><ListFilterIcon className="size-3.5" /><MethodBadge method={methodFilter} /></>}
        triggerClassName="inline-flex h-8 w-24 shrink-0 items-center justify-between rounded-md border border-slate-700 bg-slate-950 px-2 text-xs text-slate-100"
        contentClassName="min-w-36"
      />
    </div>
  );
}
