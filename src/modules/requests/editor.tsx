import { useRef, useState } from "react";
import { GenericButton } from "@/components/generic-button";
import { Input } from "@/components/ui/input";
import { EnvironmentVariableInput } from "@/components/environment-variable-input";
import { GenericDropdownMenu } from "@/components/generic-dropdown-menu";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { RequestEditorTabs, type RequestEditorTab } from "@/modules/requests/tabs/tabs";
import { RequestEditorProvider } from "@/modules/requests/context";
import { useWorkspace } from "@/components/workspace-context";
import {
  ArrowDownToLineIcon,
  ChevronDownIcon,
  Code2Icon,
  LoaderCircleIcon,
  PencilIcon,
  PlusIcon,
  SaveIcon,
  SendIcon,
  Trash2Icon,
  UploadIcon,
} from "lucide-react";
import { requestMethodColor } from "@/lib/request-method";
import { isSecretVariable, resolveRequest } from "@/domain";
import {
  cleanupCompletedQuery,
  inferUrlParameters,
} from "@/modules/requests/url-parameters";

export function RequestEditor() {
  const {
    draft,
    collection,
    environment,
    curl,
    busy,
    controller,
    saveDraft,
    send,
    updateParameter,
    updateEnvironmentOverrides,
    setDraft,
  } = useWorkspace();
  const previewVariables = {
    ...(environment?.variables ?? {}),
    ...(environment?.overrides ?? {}),
  };
  Object.entries(environment?.variableMetadata ?? {}).forEach(([name, metadata]) => {
    if (isSecretVariable(metadata)) previewVariables[name] = "******";
  });
  const previewResolved = resolveRequest(draft, previewVariables);
  const savedRequest = collection.requests.find((request) => request.id === draft.id);
  const hasUnsavedChanges = savedRequest
    ? JSON.stringify(savedRequest) !== JSON.stringify(draft)
    : false;
  const [requestTab, setRequestTab] = useState<RequestEditorTab>("params");
  const [movedQuery, setMovedQuery] = useState("");
  const [highlightedParameters, setHighlightedParameters] = useState<string[]>([]);
  const previousPathRef = useRef(draft.path);
  const activeQueryParameterIndexesRef = useRef<number[]>([]);
  const activePathParameterIndexesRef = useRef<number[]>([]);
  const highlightTimer = useRef<number | undefined>(undefined);
  const highlightNewParameters = (
    inferred: { pathParameters: { name: string }[]; queryParameters: { name: string }[] },
  ) => {
    const keys = [
      ...inferred.pathParameters
        .filter((parameter) => !(draft.pathParameters ?? []).some((item) => item.name === parameter.name))
        .map((parameter) => `pathParameters:${parameter.name}`),
      ...inferred.queryParameters
        .filter((parameter) => !(draft.queryParameters ?? []).some((item) => item.name === parameter.name))
        .map((parameter) => `queryParameters:${parameter.name}`),
    ];
    setHighlightedParameters(keys);
    if (highlightTimer.current !== undefined) window.clearTimeout(highlightTimer.current);
    highlightTimer.current = window.setTimeout(() => setHighlightedParameters([]), 1200);
  };
  const showMovedQuery = (path: string) => {
    const queryStart = path.indexOf("?");
    if (queryStart < 0) return;
    const completed = path
      .slice(queryStart + 1)
      .split("&")
      .filter((segment) => segment.includes("="));
    if (completed.length === 0) return;
    setMovedQuery(completed.join("&"));
    window.setTimeout(() => setMovedQuery(""), 1600);
  };
  const updateHeader = (
    index: number,
    field: "name" | "value" | "active",
    value: string | boolean,
  ) => {
    const headers = [...(draft.headers ?? [])];
    headers[index] = { ...headers[index], [field]: value };
    setDraft({ ...draft, headers });
  };
  const addHeader = () =>
    setDraft({
      ...draft,
      headers: [...(draft.headers ?? []), { name: "", value: "", active: true }],
    });
  const removeHeader = (index: number) =>
    setDraft({
      ...draft,
      headers: (draft.headers ?? []).filter(
        (_, headerIndex) => headerIndex !== index,
      ),
    });
  const addParameter = (kind: "pathParameters" | "queryParameters") => {
    setDraft({
      ...draft,
      [kind]: [
        ...(draft[kind] ?? []),
        { name: "parameter", required: false, active: true, value: "" },
      ],
    });
  };
  const removeParameter = (
    kind: "pathParameters" | "queryParameters",
    index: number,
  ) => {
    setDraft({
      ...draft,
      [kind]: (draft[kind] ?? []).filter(
        (_, parameterIndex) => parameterIndex !== index,
      ),
    });
  };
  const updateParameterDefinition = (
    kind: "pathParameters" | "queryParameters",
    index: number,
    field: "name" | "active",
    value: string | boolean,
  ) => {
    const parameters = [...(draft[kind] ?? [])];
    parameters[index] = { ...parameters[index], [field]: value };
    setDraft({ ...draft, [kind]: parameters });
  };
  const requestMethods = [
    ...new Set([
      draft.method.toUpperCase(),
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
    ]),
  ];
  const methodIcon = (method: string) => {
    if (method === "GET") return <ArrowDownToLineIcon />;
    if (method === "POST") return <PlusIcon />;
    if (method === "PUT") return <UploadIcon />;
    if (method === "PATCH") return <PencilIcon />;
    if (method === "DELETE") return <Trash2Icon />;
    return <Code2Icon />;
  };
  const updatePath = (path: string) => {
    const inferred = inferUrlParameters(
      path,
      draft.pathParameters,
      draft.queryParameters,
      previousPathRef.current,
      activeQueryParameterIndexesRef.current,
      activePathParameterIndexesRef.current,
    );
    const queryText = path.includes("?")
      ? path.slice(path.indexOf("?") + 1)
      : "";
    const shouldCleanCompleted =
      queryText.includes("&") && queryText.endsWith("&");
    if (shouldCleanCompleted) showMovedQuery(path);
    highlightNewParameters(inferred);
    previousPathRef.current = shouldCleanCompleted
      ? cleanupCompletedQuery(path)
      : path;
    if (shouldCleanCompleted) {
      activeQueryParameterIndexesRef.current = [];
    } else if (activeQueryParameterIndexesRef.current.length === 0 && path.includes("?")) {
      const segmentCount = path.slice(path.indexOf("?") + 1).split("&").length;
      const firstIndex = Math.max(0, inferred.queryParameters.length - segmentCount);
      activeQueryParameterIndexesRef.current = Array.from(
        { length: segmentCount },
        (_, index) => firstIndex + index,
      );
    }
    const pathParameterCount = (path.match(/(?<!\{)\{([^{}]+)\}(?!\})/g) ?? []).length;
    if (activePathParameterIndexesRef.current.length < pathParameterCount) {
      const firstIndex = Math.max(0, inferred.pathParameters.length - pathParameterCount);
      activePathParameterIndexesRef.current = [
        ...activePathParameterIndexesRef.current,
        ...Array.from(
          { length: pathParameterCount - activePathParameterIndexesRef.current.length },
          (_, index) => firstIndex + activePathParameterIndexesRef.current.length + index,
        ),
      ];
    }
    setDraft({
      ...draft,
      path: shouldCleanCompleted ? cleanupCompletedQuery(path) : path,
      pathParameters: inferred.pathParameters,
      queryParameters: inferred.queryParameters,
    });
  };
  const normalizePath = (path: string) => {
    const inferred = inferUrlParameters(
      path,
      draft.pathParameters,
      draft.queryParameters,
      previousPathRef.current,
      activeQueryParameterIndexesRef.current,
      activePathParameterIndexesRef.current,
    );
    showMovedQuery(path);
    highlightNewParameters(inferred);
    const normalizedPath = cleanupCompletedQuery(path);
    previousPathRef.current = normalizedPath;
    activeQueryParameterIndexesRef.current = [];
    activePathParameterIndexesRef.current = [];
    setDraft({ ...draft, ...inferred, path: normalizedPath });
  };
  return (
    <Panel>
      <PanelHeader>
        <div className="flex min-w-0 items-baseline gap-2">
          <span className="shrink-0 text-lg font-semibold text-slate-200">
            Request
          </span>
          <strong
            className="min-w-0 truncate text-xs font-medium uppercase tracking-[.14em] text-emerald-400"
            title={draft.name}
          >
            {draft.name}
          </strong>
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-2">
          <GenericButton
            variant="secondary"
            icon={<SaveIcon />}
            onClick={saveDraft}
            disabled={!hasUnsavedChanges || busy}
          >
            Save
          </GenericButton>
          <GenericButton
            icon={
              busy ? (
                <LoaderCircleIcon className="animate-spin" />
              ) : (
                <SendIcon />
              )
            }
            onClick={busy ? () => controller?.abort() : send}
            disabled={!busy && !previewResolved.ok}
          >
            {busy ? "Cancel" : "Send Request"}
          </GenericButton>
        </div>
      </PanelHeader>
      <Input
        aria-label="Request name"
        value={draft.name}
        onChange={(event) => setDraft({ ...draft, name: event.target.value })}
      />
      <div className="grid grid-cols-[105px_1fr] gap-2">
        <GenericDropdownMenu
          value={draft.method.toUpperCase()}
          onValueChange={(method) => setDraft({ ...draft, method })}
          items={requestMethods.map((method) => ({
            value: method,
            label: method,
            icon: methodIcon(method),
            className: `text-slate-200 focus:bg-slate-800 focus:text-slate-100 ${requestMethodColor(method)}`,
          }))}
          trigger={
            <>
              {methodIcon(draft.method)}
              <span>{draft.method.toUpperCase()}</span>
              <ChevronDownIcon />
            </>
          }
          triggerClassName={`flex h-9 w-full items-center justify-between gap-2 rounded-md border border-slate-600 px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${requestMethodColor(draft.method)}`}
          contentClassName="border-slate-700 bg-slate-900 text-slate-100"
        />
        <EnvironmentVariableInput
          aria-label="Request URL"
          environment={environment}
          value={draft.path}
          onChange={updatePath}
          onBlur={(event) => normalizePath(event.currentTarget.value)}
        />
      </div>
      <RequestEditorProvider
        value={{
          draft,
          environment,
          highlightedParameters,
          updateParameter,
          updateParameterDefinition,
          addParameter,
          removeParameter,
          updateEnvironmentOverrides,
          updateHeader,
          addHeader,
          removeHeader,
          setBody: (body) => setDraft({ ...draft, body }),
          updateField: (field, value) => setDraft({ ...draft, [field]: value }),
          setAuthentication: (authentication) =>
            setDraft({ ...draft, authentication }),
        }}
      >
        <RequestEditorTabs value={requestTab} onValueChange={setRequestTab} />
      </RequestEditorProvider>
      <div className="sticky bottom-0 z-10 mt-auto grid gap-2 bg-card/95 pt-2 backdrop-blur">
        <div className="rounded-md bg-slate-950 p-3 text-xs text-slate-400">
          <small>URL preview</small>
          <code className="block text-slate-200">
            {previewResolved.ok
              ? (() => {
                  const [baseUrl, query] = previewResolved.value.url.split("?", 2);
                  return query ? (
                    <>
                      {baseUrl}
                      <span
                        className={
                          movedQuery
                            ? "animate-pulse rounded bg-emerald-500/20 px-1 text-emerald-300"
                            : ""
                        }
                      >
                        ?{query}
                      </span>
                    </>
                  ) : (
                    previewResolved.value.url
                  );
                })()
              : (() => {
                  const missing = previewResolved.missing ?? [];
                  const secretMissing = missing.filter((name) => {
                    const metadata = environment?.variableMetadata?.[name];
                    return metadata ? isSecretVariable(metadata) : false;
                  });
                  return secretMissing.length > 0 && secretMissing.length === missing.length
                    ? `Secret variables are resolved when sending: ${secretMissing.join(", ")}`
                    : `Unresolved: ${previewResolved.missing?.join(", ") ?? previewResolved.errors.join(", ")}`;
                })()}
          </code>
          {movedQuery && (
            <small className="mt-1 block animate-pulse text-emerald-400">
              Moved query values to Parameters
            </small>
          )}
        </div>
        <div className="rounded-md bg-slate-950 p-3 text-xs text-slate-400">
          <small>curl</small>
          <code className="block whitespace-pre-wrap text-slate-200">
            {curl}
          </code>
        </div>
      </div>
    </Panel>
  );
}
