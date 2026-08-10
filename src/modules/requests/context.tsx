import { createContext, useContext, type ReactNode } from "react";
import type { Environment, RequestDefinition } from "@/domain";

export type RequestEditorParameterKind = "pathParameters" | "queryParameters";

export interface RequestEditorContextValue {
  draft: RequestDefinition;
  environment?: Environment;
  highlightedParameters: string[];
  updateParameter: (kind: RequestEditorParameterKind, index: number, value: string) => void;
  updateParameterDefinition: (kind: RequestEditorParameterKind, index: number, field: "name" | "active", value: string | boolean) => void;
  addParameter: (kind: RequestEditorParameterKind) => void;
  removeParameter: (kind: RequestEditorParameterKind, index: number) => void;
  updateEnvironmentOverrides: (value: string) => void;
  updateHeader: (index: number, field: "name" | "value" | "active", value: string | boolean) => void;
  addHeader: () => void;
  removeHeader: (index: number) => void;
  setBody: (body: RequestDefinition["body"]) => void;
  updateField: (field: "service" | "domain" | "resource" | "folder", value: string) => void;
  setAuthentication: (authentication: RequestDefinition["authentication"]) => void;
}

const RequestEditorContext = createContext<RequestEditorContextValue | null>(null);

export function RequestEditorProvider({ value, children }: { value: RequestEditorContextValue; children: ReactNode }) {
  return <RequestEditorContext.Provider value={value}>{children}</RequestEditorContext.Provider>;
}

export function useRequestEditor() {
  const context = useContext(RequestEditorContext);
  if (!context) throw new Error("useRequestEditor must be used inside RequestEditorProvider");
  return context;
}
