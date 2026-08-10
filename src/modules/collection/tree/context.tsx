import { createContext, useContext, type ReactNode } from "react";
import type { CollectionSection, RequestDefinition, RequestLocation } from "@/domain";

export interface CollectionTreeBranchActions {
  selectRequest: (request: RequestDefinition) => void;
  setActiveView: (view: "request" | "environment" | "cookies") => void;
  createRequest: (location?: RequestLocation) => void;
  createSection: (location?: RequestLocation) => void;
  deleteRequest: (request: RequestDefinition) => Promise<void>;
  deleteSection: (section: CollectionSection) => Promise<void>;
  renameSection: (section: CollectionSection) => void;
}

interface CollectionTreeContextValue extends CollectionTreeBranchActions {
  selectedId: string;
  sectionByPath: Map<string, CollectionSection>;
  expandedPaths: string[];
  setExpandedPaths: (updater: (current: string[]) => string[]) => void;
}

const CollectionTreeContext = createContext<CollectionTreeContextValue | null>(null);

export function CollectionTreeProvider({
  value,
  children,
}: {
  value: CollectionTreeContextValue;
  children: ReactNode;
}) {
  return (
    <CollectionTreeContext.Provider value={value}>
      {children}
    </CollectionTreeContext.Provider>
  );
}

export function useCollectionTree() {
  const context = useContext(CollectionTreeContext);
  if (!context) throw new Error("useCollectionTree must be used inside CollectionTreeProvider");
  return context;
}
