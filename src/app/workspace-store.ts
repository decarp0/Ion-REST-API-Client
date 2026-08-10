import { useReducer } from "react";
import type {
  Collection,
  CollectionSection,
  Environment,
  RequestLocation,
  RequestDefinition,
} from "@/domain";

export interface CollectionSectionDialog {
  location: RequestLocation;
  name: string;
  section?: CollectionSection;
}

export const demoCollection: Collection = {
  schemaVersion: "1.0",
  id: "demo",
  name: "Demo Collection",
  requests: [{
    id: "health", name: "Health check", service: "demo", domain: "system",
    resource: "health", method: "GET", path: "{{operationBaseUrl}}/health",
    body: { type: "none" }, authentication: { mode: "none" },
  }],
};

export interface WorkspaceState {
  collection: Collection;
  environment?: Environment;
  environments: Environment[];
  selectedId: string;
  query: string;
  methodFilter: string;
  draft: RequestDefinition;
  message: string;
  response: string;
  responseHeaders: Record<string, string>;
  busy: boolean;
  controller?: AbortController;
  collectionFile?: File;
  environmentFile?: File;
  collectionSource: string;
  collectionDirectory: string;
  environmentSource: string;
  selectionReady: boolean;
  activeView: "request" | "environment" | "cookies";
  sectionDialog?: CollectionSectionDialog;
}

export const initialWorkspaceState: WorkspaceState = {
  collection: demoCollection,
  environments: [],
  selectedId: demoCollection.requests[0].id,
  query: "",
  methodFilter: "all",
  draft: demoCollection.requests[0],
  message: "",
  response: "",
  responseHeaders: {},
  busy: false,
  collectionSource: "",
  collectionDirectory: "",
  environmentSource: "",
  selectionReady: false,
  activeView: "request",
};

type Setter<T> = T | ((current: T) => T);
function isUpdater<T>(value: Setter<T>): value is (current: T) => T {
  return typeof value === "function";
}
export type WorkspaceAction = {
  [K in keyof WorkspaceState]-?: {
    type: "set";
    field: K;
    value: Setter<WorkspaceState[K]>;
  };
}[keyof WorkspaceState];

function valueOf<T>(value: Setter<T>, current: T): T {
  return isUpdater(value) ? value(current) : value;
}

export function workspaceReducer(
  state: WorkspaceState,
  action: WorkspaceAction,
): WorkspaceState {
  switch (action.field) {
    case "collection": return { ...state, collection: valueOf(action.value, state.collection) };
    case "environment": return { ...state, environment: valueOf(action.value, state.environment) };
    case "environments": return { ...state, environments: valueOf(action.value, state.environments) };
    case "selectedId": return { ...state, selectedId: valueOf(action.value, state.selectedId) };
    case "query": return { ...state, query: valueOf(action.value, state.query) };
    case "methodFilter": return { ...state, methodFilter: valueOf(action.value, state.methodFilter) };
    case "draft": return { ...state, draft: valueOf(action.value, state.draft) };
    case "message": return { ...state, message: valueOf(action.value, state.message) };
    case "response": return { ...state, response: valueOf(action.value, state.response) };
    case "responseHeaders": return { ...state, responseHeaders: valueOf(action.value, state.responseHeaders) };
    case "busy": return { ...state, busy: valueOf(action.value, state.busy) };
    case "controller": return { ...state, controller: valueOf(action.value, state.controller) };
    case "collectionFile": return { ...state, collectionFile: valueOf(action.value, state.collectionFile) };
    case "environmentFile": return { ...state, environmentFile: valueOf(action.value, state.environmentFile) };
    case "collectionSource": return { ...state, collectionSource: valueOf(action.value, state.collectionSource) };
    case "collectionDirectory": return { ...state, collectionDirectory: valueOf(action.value, state.collectionDirectory) };
    case "environmentSource": return { ...state, environmentSource: valueOf(action.value, state.environmentSource) };
    case "selectionReady": return { ...state, selectionReady: valueOf(action.value, state.selectionReady) };
    case "activeView": return { ...state, activeView: valueOf(action.value, state.activeView) };
    case "sectionDialog": return { ...state, sectionDialog: valueOf(action.value, state.sectionDialog) };
  }
}

export type WorkspaceDispatch = (action: WorkspaceAction) => void;
export type WorkspaceSetter<K extends keyof WorkspaceState> = (
  value: Setter<WorkspaceState[K]>,
) => void;

export function useWorkspaceStore() {
  const [state, dispatch] = useReducer(workspaceReducer, initialWorkspaceState);
  return {
    state,
    dispatch,
    setCollection: (value: Setter<Collection>) => dispatch({ type: "set", field: "collection", value }),
    setEnvironment: (value: Setter<Environment | undefined>) => dispatch({ type: "set", field: "environment", value }),
    setEnvironments: (value: Setter<Environment[]>) => dispatch({ type: "set", field: "environments", value }),
    setSelectedId: (value: Setter<string>) => dispatch({ type: "set", field: "selectedId", value }),
    setQuery: (value: Setter<string>) => dispatch({ type: "set", field: "query", value }),
    setMethodFilter: (value: Setter<string>) => dispatch({ type: "set", field: "methodFilter", value }),
    setDraft: (value: Setter<RequestDefinition>) => dispatch({ type: "set", field: "draft", value }),
    setMessage: (value: Setter<string>) => dispatch({ type: "set", field: "message", value }),
    setResponse: (value: Setter<string>) => dispatch({ type: "set", field: "response", value }),
    setResponseHeaders: (value: Setter<Record<string, string>>) => dispatch({ type: "set", field: "responseHeaders", value }),
    setBusy: (value: Setter<boolean>) => dispatch({ type: "set", field: "busy", value }),
    setController: (value: Setter<AbortController | undefined>) => dispatch({ type: "set", field: "controller", value }),
    setCollectionFile: (value: Setter<File | undefined>) => dispatch({ type: "set", field: "collectionFile", value }),
    setEnvironmentFile: (value: Setter<File | undefined>) => dispatch({ type: "set", field: "environmentFile", value }),
    setCollectionSource: (value: Setter<string>) => dispatch({ type: "set", field: "collectionSource", value }),
    setCollectionDirectory: (value: Setter<string>) => dispatch({ type: "set", field: "collectionDirectory", value }),
    setEnvironmentSource: (value: Setter<string>) => dispatch({ type: "set", field: "environmentSource", value }),
    setSelectionReady: (value: Setter<boolean>) => dispatch({ type: "set", field: "selectionReady", value }),
    setActiveView: (value: Setter<"request" | "environment" | "cookies">) => dispatch({ type: "set", field: "activeView", value }),
    setSectionDialog: (value: Setter<CollectionSectionDialog | undefined>) => dispatch({ type: "set", field: "sectionDialog", value }),
  };
}
