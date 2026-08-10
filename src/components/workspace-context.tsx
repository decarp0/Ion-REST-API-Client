import { createContext, useContext, type ReactNode } from "react";
import { Collection, CollectionSection, Environment, RequestDefinition, RequestLocation, resolveRequest } from "@/domain";
import type { Cookie } from "@/modules/cookies/jar";

export interface WorkspaceContextValue {
  collection: Collection;
  environment?: Environment;
  environments: Environment[];
  collectionFile?: File;
  environmentFile?: File;
  visibleRequests: RequestDefinition[];
  selectedId: string;
  query: string;
  methodFilter: string;
  draft: RequestDefinition;
  resolved: ReturnType<typeof resolveRequest>;
  curl: string;
  response: string;
  responseHeaders: Record<string, string>;
  busy: boolean;
  controller?: AbortController;
  importResource: (file: File | File[], kind: "collection" | "environment") => void;
  reload: (file: File | undefined, kind: "collection" | "environment") => void;
  download: (name: string, value: unknown) => void;
  exportCollectionArchive: () => Promise<Blob>;
  createRequest: (location?: RequestLocation) => void;
  createCollection: () => Promise<void>;
  closeCollection: () => void;
  saveCollection: () => Promise<void>;
  deleteRequest: (request: RequestDefinition) => Promise<void>;
  deleteSection: (section: CollectionSection) => Promise<void>;
  createSection: (location?: RequestLocation) => void;
  renameSection: (section: CollectionSection) => void;
  openCollectionDirectory: () => Promise<void>;
  selectEnvironment: (name: string) => void;
  selectRequest: (request: RequestDefinition) => void;
  setQuery: (value: string) => void;
  setMethodFilter: (value: string) => void;
  saveDraft: () => void;
  send: () => void;
  updateParameter: (kind: "pathParameters" | "queryParameters", index: number, value: string) => void;
  updateEnvironmentOverrides: (value: string) => void;
  updateEnvironmentVariables: (value: string) => void;
  activeView: "request" | "environment" | "cookies";
  setActiveView: (view: "request" | "environment" | "cookies") => void;
  cookies: Cookie[];
  removeCookie: (cookie: Cookie) => void;
  clearCookies: () => void;
  requestClearCookiesConfirmation: () => void;
  updateEnvironmentJson: (value: string) => void;
  saveEnvironment: (environment?: Environment) => Promise<void>;
  setMessage: (message: string) => void;
  createEnvironment: () => void;
  deleteEnvironment: () => Promise<void>;
  setDraft: (draft: RequestDefinition) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export function WorkspaceProvider({ value, children }: { value: WorkspaceContextValue; children: ReactNode }) {
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return value;
}
