import { useMemo, useRef, useState } from "react";
import { isSecretVariable, resolveRequest } from "@/domain";
import {
  exportCollectionArchive,
} from "@/application";
import {
  executeRequest as executeWorkspaceRequest,
  formatExecutionResponse,
  requestCurl,
} from "@/modules/requests/execution";
import type { WorkspaceContextValue } from "@/components/workspace-context";
import {
  useCollectionWorkflow,
} from "@/modules/requests/controller";
import { useEnvironmentWorkflow } from "@/modules/environment/use-environment-workflow";
import { useCollectionLoading } from "@/modules/collection/loading";
import { useWorkspaceStore } from "@/app/workspace-store";
import { CookieJar, type Cookie } from "@/modules/cookies/jar";
import { getSecret, secretScope } from "@/modules/secrets/store";

export function useWorkspaceController() {
  const cookieJars = useRef(new Map<string, CookieJar>());
  const [cookieClearDialog, setCookieClearDialog] = useState(false);
  const {
    state: {
      collection, environment, environments, selectedId, query, methodFilter,
      draft, message, response, responseHeaders, busy, controller,
      collectionFile, environmentFile, collectionSource, collectionDirectory,
      environmentSource, selectionReady, activeView, sectionDialog,
    },
    setCollection, setEnvironment, setEnvironments, setSelectedId, setQuery,
    setMethodFilter, setDraft, setMessage, setResponse, setResponseHeaders,
    setBusy, setController, setActiveView, setSectionDialog, setCollectionFile,
    setEnvironmentFile, setCollectionSource, setCollectionDirectory,
    setEnvironmentSource, setSelectionReady,
  } = useWorkspaceStore();
  const collectionLoading = useCollectionLoading({
    collection,
    environment,
    selectedId,
    setCollection,
    setEnvironment,
    setEnvironments,
    setSelectedId,
    selectRequest: (request) => {
      setSelectedId(request.id);
      setDraft(structuredClone(request));
      setResponse("");
      setResponseHeaders({});
      setMessage("");
    },
    setMessage,
    collectionFile,
    environmentFile,
    collectionSource,
    collectionDirectory,
    environmentSource,
    selectionReady,
    setCollectionFile,
    setEnvironmentFile,
    setCollectionSource,
    setCollectionDirectory,
    setEnvironmentSource,
    setSelectionReady,
  });
  const { importResource, reload, openCollectionDirectory } = collectionLoading;
  const collectionWorkflow = useCollectionWorkflow({
    collection,
    draft,
    selectedId,
    collectionDirectory,
    setCollection,
    setDraft,
    setSelectedId,
    setResponse,
    setResponseHeaders,
    setMessage,
    setSectionDialog,
  });
  const environmentWorkflow = useEnvironmentWorkflow({
    collection,
    environment,
    environments,
    collectionDirectory,
    setCollection,
    setEnvironment,
    setEnvironments,
    setEnvironmentSource,
    setActiveView,
    setMessage,
  });
  const {
    selectRequest,
    saveDraft,
    createRequest,
    deleteRequest,
    createSection,
    deleteSection,
    renameSection,
    updateParameter,
  } = collectionWorkflow;
  const {
    selectEnvironment,
    updateEnvironmentOverrides,
    updateEnvironmentVariables,
    updateEnvironmentJson,
    saveEnvironment,
    createEnvironment,
    deleteEnvironment,
  } = environmentWorkflow;
  const visibleRequests = useMemo(
    () =>
      collection.requests.filter((request) => {
        const text = JSON.stringify(request).toLowerCase();
        return (
          text.includes(query.toLowerCase()) &&
          (methodFilter === "all" ||
            request.method.toUpperCase() === methodFilter)
        );
      }),
    [collection.requests, methodFilter, query],
  );
  const variables = environment
    ? { ...environment.variables, ...environment.overrides }
    : {};
  const resolved = resolveRequest(draft, variables);
  const cookieJarKey = `${collection.id}:${environment?.name ?? "none"}`;
  const cookieJar = cookieJars.current.get(cookieJarKey) ?? new CookieJar();
  cookieJars.current.set(cookieJarKey, cookieJar);
  const send = async () => {
    if (!environment) {
      setMessage("Cannot send: create or select an Environment first");
      return;
    }
    const runtimeVariables = { ...variables };
    for (const [name, metadata] of Object.entries(environment.variableMetadata ?? {})) {
      if (isSecretVariable(metadata)) {
        const value = await getSecret(secretScope(collection.id, environment.name, name));
        if (value !== undefined) runtimeVariables[name] = value;
      }
    }
    const runtimeResolved = resolveRequest(draft, runtimeVariables);
    if (!runtimeResolved.ok) {
      setMessage(
        `Cannot send: ${runtimeResolved.missing?.join(", ") ?? runtimeResolved.errors.join(", ")}`,
      );
      return;
    }
    if (draft.body.type === "json" && draft.body.content) {
      try {
        JSON.parse(draft.body.content);
      } catch {
        setMessage("Cannot send: JSON body is invalid");
        return;
      }
    }
    if (!(await saveDraft())) return;

    const nextController = new AbortController();
    setController(nextController);
    setBusy(true);
    setMessage("");
    try {
      const result = await executeWorkspaceRequest(
        draft,
        { ...environment, variables: runtimeVariables },
        nextController.signal,
        cookieJar,
      );
      setResponseHeaders(result.headers);
      setResponse(formatExecutionResponse(result));
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setMessage("Execution cancelled");
      } else if (error instanceof TypeError) {
        setMessage(
          "Request could not be sent. Browser mode blocks many cross-origin URLs (CORS); use a CORS-enabled service. Native desktop HTTP transport is not configured yet.",
        );
      } else {
        setMessage(`Request failed: ${String(error)}`);
      }
    } finally {
      setBusy(false);
      setController(undefined);
    }
  };

  const curl = environment
    ? (() => {
        try {
          return requestCurl(draft, environment);
        } catch {
          return "Resolve all variables before generating curl.";
        }
      })()
    : "Resolve all variables before generating curl.";

  const download = (name: string, value: unknown) => {
    const link = document.createElement("a");
    const blob =
      value instanceof Blob
        ? value
        : new Blob([JSON.stringify(value, null, 2)], {
            type: "application/json",
          });
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const workspaceValue: WorkspaceContextValue = {
    collection,
    environment,
    environments,
    collectionFile,
    environmentFile,
    visibleRequests,
    selectedId,
    query,
    methodFilter,
    draft,
    resolved,
    curl,
    response,
    responseHeaders,
    busy,
    controller,
    importResource,
    reload,
    download,
    selectRequest,
    setQuery,
    setMethodFilter,
    saveDraft,
    send,
    updateParameter,
    updateEnvironmentOverrides,
    updateEnvironmentVariables,
    activeView,
    setActiveView,
    updateEnvironmentJson,
    saveEnvironment,
    setMessage,
    createEnvironment,
    deleteEnvironment,
    setDraft,
    exportCollectionArchive: () => exportCollectionArchive(collection),
    createRequest,
    deleteRequest,
    deleteSection,
    createSection,
    renameSection,
    openCollectionDirectory,
    selectEnvironment,
    cookies: cookieJar.getAll(),
    removeCookie: (cookie: Cookie) => cookieJar.remove(cookie.name, cookie.domain, cookie.path),
    clearCookies: () => cookieJar.clear(),
    requestClearCookiesConfirmation: () => setCookieClearDialog(true),
  };

  return {
    workspaceValue,
    message,
    activeView,
    collection,
    environment,
    sectionDialog,
    setSectionDialog,
    confirmCreateSection: () =>
      collectionWorkflow.confirmCreateSection(sectionDialog),
    cookieClearDialog,
    confirmClearCookies: () => {
      cookieJar.clear();
      setCookieClearDialog(false);
    },
    cancelClearCookies: () => setCookieClearDialog(false),
  };
}
