import JSZip from "jszip";
import {
  Collection,
  Environment,
  isSecretVariable,
  normalizeJsonText,
  Result,
  RequestDefinition,
  resolveRequest,
  nestEnvironmentValues,
  validateCollection,
  validateEnvironment,
} from "@/domain";
import { CookieJar } from "@/modules/cookies/jar";

export interface CollectionFile {
  path: string;
  content: string;
  requestId?: string;
}

interface CollectionManifest {
  schemaVersion: string;
  id: string;
  name: string;
  requests: { id: string; file: string }[];
  sections?: Collection["sections"];
  environments?: unknown[];
}

export function serializeEnvironment(environment: Environment) {
  return {
    ...environment,
    variables: nestEnvironmentValues(environment.variables),
    ...(environment.overrides
      ? { overrides: nestEnvironmentValues(environment.overrides) }
      : {}),
  };
}

export interface TransportRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: string;
  signal?: AbortSignal;
}

export interface TransportResponse {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  durationMs: number;
}

export interface HttpTransport {
  send(request: TransportRequest): Promise<Omit<TransportResponse, "durationMs">>;
}

export const fetchTransport: HttpTransport = {
  async send(request) {
    const response = await fetch(request.url, {
      method: request.method,
      headers: request.headers,
      body: request.body,
      signal: request.signal,
    });
    const body = await response.text();
    return {
      status: response.status,
      statusText: response.statusText,
      headers: Object.fromEntries(response.headers.entries()),
      body,
    };
  },
};

export class ClientState {
  activeCollection?: Collection;
  activeEnvironment?: Environment;
  collectionSource?: string;
  environmentSource?: string;
}

export function importCollection(serialized: string): Result<Collection> {
  try {
    return validateCollection(JSON.parse(serialized));
  } catch {
    return { ok: false, errors: ["Collection is not valid JSON"] };
  }
}

function parseJson(content: string, label: string): Result<unknown> {
    try {
      return { ok: true, value: JSON.parse(content) };
    } catch {
      return { ok: false, errors: [`${label} is not valid JSON`] };
    }
  }

function isSafeRelativePath(path: string): boolean {
    return path.length > 0
      && !path.startsWith("/")
      && !path.split("/").some((segment) => segment === ".." || segment === "");
  }

export function collectionFiles(collection: Collection): CollectionFile[] {
    const usedPaths = new Set<string>();
    const segment = (value: string | undefined, fallback: string) => {
      const normalized = (value ?? fallback).trim().replace(/[^A-Za-z0-9._-]+/g, "-");
      return normalized || fallback;
    };
    const requestFiles = collection.requests.map((request) => {
      const parts = [
        "requests",
        ...[request.service, request.domain, request.resource]
          .filter((value): value is string => Boolean(value))
          .map((value) => segment(value, "section")),
        ...(request.folder ? [segment(request.folder, "folder")] : []),
        `${segment(request.name, segment(request.id, "request"))}.json`,
      ];
      let path = parts.join("/");
      let suffix = 2;
      while (usedPaths.has(path)) {
        path = `${parts.slice(0, -1).join("/")}/${segment(request.id, "request")}-${suffix}.json`;
        suffix += 1;
      }
      usedPaths.add(path);
      return { id: request.id, file: path, request };
    });
    const manifest: CollectionManifest = {
      schemaVersion: collection.schemaVersion,
      id: collection.id,
      name: collection.name,
      requests: requestFiles.map(({ id, file }) => ({ id, file })),
      sections: collection.sections,
      environments: collection.environments?.map(serializeEnvironment),
    };
    const environmentFiles = (collection.environments ?? []).map((environment) => ({
      path: `environments/${segment(environment.name, "environment")}.json`,
      content: JSON.stringify(serializeEnvironment(environment), null, 2),
    }));
    return [
      { path: "collection.json", content: JSON.stringify(manifest, null, 2) },
      ...requestFiles.map(({ id, file, request }) => ({ path: file, content: JSON.stringify(request, null, 2), requestId: id })),
      ...environmentFiles,
    ];
  }

export function importCollectionFiles(files: CollectionFile[]): Result<Collection> {
    const manifestFile = files.find((file) => file.path === "collection.json" || file.path.endsWith("/collection.json"));
    if (!manifestFile) return { ok: false, errors: ["Collection manifest collection.json is required"] };
    const manifestResult = parseJson(manifestFile.content, "Collection manifest");
    if (!manifestResult.ok) return manifestResult;
    const manifest = manifestResult.value as Partial<CollectionManifest>;
    if (!Array.isArray(manifest.requests)) return { ok: false, errors: ["Collection manifest requests must be an array"] };
    const prefix = manifestFile.path.endsWith("/collection.json")
      ? manifestFile.path.slice(0, -"collection.json".length)
      : "";
    const requestFiles = manifest.requests.map((entry, index) => {
      if (!entry || typeof entry !== "object" || typeof entry.id !== "string" || typeof entry.file !== "string") {
        return { ok: false as const, errors: [`Collection manifest request ${index} must contain id and file`] };
      }
      if (!isSafeRelativePath(entry.file)) {
        return { ok: false as const, errors: [`Collection manifest request ${entry.id} has an invalid file path`] };
      }
      const expectedPath = `${prefix}${entry.file}`;
      const file = files.find((candidate) => candidate.path === expectedPath || candidate.path === entry.file);
      if (!file) return { ok: false as const, errors: [`Request file is missing: ${entry.file}`] };
      const request = parseJson(file.content, `Request file ${entry.file}`);
      if (!request.ok) return request;
      if (typeof request.value !== "object" || request.value === null || (request.value as { id?: string }).id !== entry.id) {
        return { ok: false as const, errors: [`Request file ${entry.file} id does not match the manifest`] };
      }
      return request;
    });
    const errors = requestFiles.flatMap((result) => result.ok ? [] : result.errors);
    if (errors.length > 0) return { ok: false, errors };
    const validRequestFiles = requestFiles.filter(
      (result): result is { ok: true; value: unknown } => result.ok,
    );
    const environmentResults = (manifest.environments ?? []).map((environment, index) => {
      const result = validateEnvironment(environment);
      return result.ok
        ? result
        : { ok: false as const, errors: result.errors.map((error) => `Environment ${index}: ${error}`) };
    });
    const environmentErrors = environmentResults.flatMap((result) => result.ok ? [] : result.errors);
    if (environmentErrors.length > 0) return { ok: false, errors: environmentErrors };
    const collection = {
      schemaVersion: manifest.schemaVersion,
      id: manifest.id,
      name: manifest.name,
      requests: validRequestFiles.map((result) => result.value),
      sections: manifest.sections,
      environments: environmentResults
        .filter((result): result is { ok: true; value: Environment } => result.ok)
        .map((result) => result.value),
    };
    return validateCollection(collection);
  }

export async function importCollectionArchive(data: ArrayBuffer | Uint8Array): Promise<Result<Collection>> {
    try {
      const archive = await JSZip.loadAsync(data);
      const files: CollectionFile[] = [];
      for (const entry of Object.values(archive.files)) {
        if (!entry.dir && entry.name.toLowerCase().endsWith(".json")) {
          files.push({ path: entry.name.replace(/^\/+/, ""), content: await entry.async("text") });
        }
      }
      return importCollectionFiles(files);
    } catch (error) {
      return { ok: false, errors: [`Could not read Collection archive: ${String(error)}`] };
    }
  }

export async function exportCollectionArchive(collection: Collection): Promise<Blob> {
    const archive = new JSZip();
    for (const file of collectionFiles(collection)) archive.file(file.path, file.content);
    return archive.generateAsync({ type: "blob" });
}

export function importEnvironment(serialized: string): Result<Environment> {
  try {
    return validateEnvironment(JSON.parse(normalizeJsonText(serialized)));
  } catch {
    return { ok: false, errors: ["Environment is not valid JSON"] };
  }
}

export function selectResources(
  state: ClientState,
  collection?: Collection,
  environment?: Environment,
): ClientState {
  const next = new ClientState();
  next.activeCollection = collection ?? state.activeCollection;
  next.activeEnvironment = environment ?? state.activeEnvironment;
  next.collectionSource = state.collectionSource;
  next.environmentSource = state.environmentSource;
  return next;
}

export function reloadCollection(state: ClientState, serialized: string): Result<Collection> {
  const result = importCollection(serialized);
  if (result.ok) state.activeCollection = result.value;
  return result;
}

export function reloadEnvironment(state: ClientState, serialized: string): Result<Environment> {
  const result = importEnvironment(serialized);
  if (result.ok) state.activeEnvironment = result.value;
  return result;
}

export function storageSnapshot(state: ClientState): {
  collectionSource?: string;
  environmentSource?: string;
  collectionId?: string;
  environmentName?: string;
} {
  return {
    collectionSource: state.collectionSource,
    environmentSource: state.environmentSource,
    collectionId: state.activeCollection?.id,
    environmentName: state.activeEnvironment?.name,
  };
}

export function exportCurl(request: RequestDefinition, environment: Environment): string {
  const variables = { ...environment.variables, ...environment.overrides };
  Object.entries(environment.variableMetadata ?? {}).forEach(([name, metadata]) => {
    if (isSecretVariable(metadata)) variables[name] = "******";
  });
  const resolved = resolveRequest(request, variables);
  if (!resolved.ok) throw new Error(`Cannot generate curl: ${resolved.missing?.join(", ") ?? "unresolved Request"}`);
  const isSensitiveHeader = (name: string) =>
    /authorization|api[-_]?key|token|secret|password|credential|cookie/i.test(name);
  const headers = Object.entries(resolved.value.headers)
    .map(([name, value]) => {
      const safeValue = isSensitiveHeader(name) ? "<redacted>" : value;
      return ` -H '${name}: ${safeValue.replaceAll("'", "'\\''")}'`;
    })
    .join("");
  const body = resolved.value.body ? ` --data '${resolved.value.body.replaceAll("'", "'\\''")}'` : "";
  return `curl -X ${resolved.value.method} '${resolved.value.url.replaceAll("'", "'\\''")}'${headers}${body}`;
}

export function formatResponse(raw: string): { formatted: string; raw: string } {
  try {
    return { formatted: JSON.stringify(JSON.parse(raw), null, 2), raw };
  } catch {
    return { formatted: raw, raw };
  }
}

export async function executeRequest(
  request: RequestDefinition,
  environment: Environment,
  transport: HttpTransport,
  signal?: AbortSignal,
  cookieJar?: CookieJar,
): Promise<TransportResponse> {
  const resolved = resolveRequest(request, { ...environment.variables, ...environment.overrides });
  if (!resolved.ok) throw new Error(resolved.missing?.length ? `Unresolved variables: ${resolved.missing.join(", ")}` : resolved.errors.join("; "));
  const started = performance.now();
  const headers = { ...resolved.value.headers };
  if (cookieJar && !Object.keys(headers).some((name) => name.toLowerCase() === "cookie")) {
    const cookieHeader = cookieJar.headerForRequest(resolved.value.url);
    if (cookieHeader) headers.Cookie = cookieHeader;
  }
  const response = await transport.send({ ...resolved.value, headers, signal });
  const setCookie = response.headers["set-cookie"] ?? response.headers["Set-Cookie"];
  if (cookieJar && setCookie) {
    cookieJar.setFromResponse(resolved.value.url, setCookie.split(/,(?=\s*[^;,=]+=[^;,]+)/));
  }
  return { ...response, durationMs: Math.round(performance.now() - started) };
}
