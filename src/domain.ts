export type Result<T> = { ok: true; value: T } | { ok: false; errors: string[] };
export type Stage = "local" | "dev" | "int";

export function normalizeJsonText(value: string): string {
  return value.replace(/[“”]/g, '"');
}

export interface Parameter {
  name: string;
  required: boolean;
  active?: boolean;
  value?: string;
}

export interface RequestDefinition {
  id: string;
  name: string;
  service?: string;
  domain?: string;
  resource?: string;
  folder?: string;
  method: string;
  path: string;
  pathParameters?: Parameter[];
  queryParameters?: Parameter[];
  headers?: { name: string; value: string; active?: boolean }[];
  body: { type: "none" | "json"; content?: string };
  expectedStatuses?: number[];
  authentication: { mode: "none" | "bearer" | "basic" | "oauth2" | "custom-required"; token?: string };
  documentation?: string;
}

export interface Collection {
  schemaVersion: string;
  id: string;
  name: string;
  requests: RequestDefinition[];
  sections?: CollectionSection[];
  environments?: Environment[];
}

export interface CollectionSection {
  name: string;
  service?: string;
  domain?: string;
  resource?: string;
}

export interface RequestLocation {
  service?: string;
  domain?: string;
  resource?: string;
  folder?: string;
}

export interface Environment {
  schemaVersion: string;
  name: string;
  stage?: Stage;
  variables: Record<string, string>;
  overrides?: Record<string, string>;
  variableMetadata?: Record<string, EnvironmentVariableMetadata>;
}

export interface EnvironmentVariableMetadata {
  description?: string;
  type: "string" | "url" | "uuid" | "number";
  required: boolean;
  secret?: boolean;
  secretRef?: boolean;
}

export function isSecretVariable(metadata: EnvironmentVariableMetadata): boolean {
  return metadata.secret === true || metadata.secretRef === true;
}

export interface ResolvedRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: string;
  authentication: RequestDefinition["authentication"];
}

export function nestEnvironmentValues(
  values: Record<string, string> | undefined,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  Object.entries(values ?? {}).forEach(([path, value]) => {
    const segments = path.split(".").filter(Boolean);
    if (segments.length === 0) return;
    let target = result;
    segments.slice(0, -1).forEach((segment) => {
      const current = target[segment];
      if (!isRecord(current)) target[segment] = {};
      target = target[segment] as Record<string, unknown>;
    });
    target[segments.at(-1)!] = value;
  });
  return result;
}

const stages = new Set<Stage>(["local", "dev", "int"]);
const methods = /^[A-Za-z]+$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateVersion(value: unknown, label: string, errors: string[]): value is string {
  if (typeof value !== "string" || !/^1\.\d+$/.test(value)) {
    errors.push(`${label} must use a supported 1.x schema version`);
    return false;
  }
  return true;
}

function validateParameters(value: unknown, label: string, errors: string[]): value is Parameter[] {
  if (value === undefined) return true;
  if (!Array.isArray(value)) {
    errors.push(`${label} must be an array`);
    return false;
  }
  value.forEach((item, index) => {
    if (!isRecord(item) || typeof item.name !== "string" || typeof item.required !== "boolean"
      || (item.active !== undefined && typeof item.active !== "boolean")) {
      errors.push(`${label}[${index}] must contain name, required, and optional active flag`);
    }
  });
  return true;
}

export function validateCollection(input: unknown): Result<Collection> {
  const errors: string[] = [];
  if (!isRecord(input)) return { ok: false, errors: ["Collection must be an object"] };
  validateVersion(input.schemaVersion, "Collection schemaVersion", errors);
  if (typeof input.id !== "string" || input.id.length === 0) errors.push("Collection id is required");
  if (typeof input.name !== "string" || input.name.length === 0) errors.push("Collection name is required");
  if (!Array.isArray(input.requests)) errors.push("Collection requests must be an array");
  if (input.sections !== undefined && (!Array.isArray(input.sections) || input.sections.some((section) => !isRecord(section) || typeof section.name !== "string" || section.name.length === 0))) {
    errors.push("Collection sections must contain named objects");
  }
  const requests = Array.isArray(input.requests) ? input.requests : [];
  const ids = new Set<string>();
  requests.forEach((item, index) => {
    if (!isRecord(item)) {
      errors.push(`Request ${index} must be an object`);
      return;
    }
    if (typeof item.id !== "string" || item.id.length === 0) errors.push(`Request ${index} id is required`);
    if (typeof item.id === "string" && ids.has(item.id)) errors.push(`Request ID is duplicated: ${item.id}`);
    if (typeof item.id === "string") ids.add(item.id);
    if (typeof item.name !== "string" || item.name.length === 0) errors.push(`Request ${index} name is required`);
    if (typeof item.method !== "string" || !methods.test(item.method)) errors.push(`Request ${index} method is invalid`);
    if (typeof item.path !== "string" || item.path.length === 0) errors.push(`Request ${index} path is required`);
    validateParameters(item.pathParameters, `Request ${index} pathParameters`, errors);
    validateParameters(item.queryParameters, `Request ${index} queryParameters`, errors);
    if (!isRecord(item.body) || !["none", "json"].includes(String(item.body?.type))) {
      errors.push(`Request ${index} body must be none or json`);
    } else if (item.body.type === "json" && typeof item.body.content === "string") {
      try {
        JSON.parse(item.body.content.replace(/\{\{[^{}]+\}\}/g, "null"));
      } catch {
        errors.push(`Request ${index} JSON body is invalid`);
      }
    }
    if (!isRecord(item.authentication) || !["none", "bearer", "basic", "oauth2", "custom-required"].includes(String(item.authentication?.mode))
      || (item.authentication?.token !== undefined && typeof item.authentication.token !== "string")) {
      errors.push(`Request ${index} authentication mode is invalid`);
    }
  });
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: input as unknown as Collection };
}

export function validateEnvironment(input: unknown): Result<Environment> {
  const errors: string[] = [];
  if (!isRecord(input)) return { ok: false, errors: ["Environment must be an object"] };
  validateVersion(input.schemaVersion, "Environment schemaVersion", errors);
  if (typeof input.name !== "string" || input.name.length === 0) errors.push("Environment name is required");
  if (input.stage !== undefined && (typeof input.stage !== "string" || !stages.has(input.stage as Stage))) {
    errors.push("Environment stage must be local, dev, or int");
  }
  const flattenVariables = (value: Record<string, unknown>, prefix = "", output: Record<string, string> = {}) => {
    Object.entries(value).forEach(([name, entry]) => {
      const key = prefix ? `${prefix}.${name}` : name;
      if (typeof entry === "string" || typeof entry === "number" || typeof entry === "boolean") output[key] = String(entry);
      else if (isRecord(entry)) flattenVariables(entry, key, output);
    });
    return output;
  };
  if (!isRecord(input.variables)) errors.push("Environment variables must be an object");
  const variableValues = isRecord(input.variables) ? flattenVariables(input.variables) : {};
  if (input.overrides !== undefined && !isRecord(input.overrides)) {
    errors.push("Environment overrides must be an object");
  }
  if (input.variableMetadata !== undefined) {
    if (!isRecord(input.variableMetadata)) {
      errors.push("Environment variableMetadata must be an object");
    } else {
      Object.entries(input.variableMetadata).forEach(([name, metadata]) => {
        if (!isRecord(metadata)
          || !["string", "url", "uuid", "number"].includes(String(metadata.type))
          || typeof metadata.required !== "boolean"
          || (metadata.description !== undefined && typeof metadata.description !== "string")
          || (metadata.secret !== undefined && typeof metadata.secret !== "boolean")
          || (metadata.secretRef !== undefined && typeof metadata.secretRef !== "boolean")) {
          errors.push(`Environment variableMetadata.${name} is invalid`);
        }
        if (
          isRecord(metadata)
          && (metadata.secret === true || metadata.secretRef === true)
          && name in variableValues
          && variableValues[name] !== ""
        ) {
          errors.push(`Environment secret reference ${name} cannot contain a value`);
        }
      });
    }
  }
  if (errors.length > 0) return { ok: false, errors };
  const overrideValues = isRecord(input.overrides)
    ? flattenVariables(input.overrides)
    : undefined;
  return {
    ok: true,
    value: {
      ...input,
      variables: variableValues,
      ...(overrideValues ? { overrides: overrideValues } : {}),
    } as unknown as Environment,
  };
}

function substitute(
  template: string,
  variables: Record<string, string>,
  missing: Set<string>,
  allowSingleBraces = true,
): string {
  const pattern = allowSingleBraces
    ? /\{\{([^}]+)\}\}|\{([^}]+)\}/g
    : /\{\{([^}]+)\}\}/g;
  return template.replace(pattern, (match, doubleName, singleName) => {
    const name = String(doubleName ?? singleName).trim();
    if (!(name in variables)) {
      missing.add(name);
      return match;
    }
    return doubleName ? variables[name] : encodeURIComponent(variables[name]);
  });
}

export function resolveRequest(request: RequestDefinition, variables: Record<string, string>): Result<ResolvedRequest> & { url?: string; missing?: string[] } {
  if (!["none", "bearer"].includes(request.authentication.mode)) {
    return { ok: false, errors: ["Only bearer token authentication is supported"] };
  }
  const missing = new Set<string>();
  let url = substitute(request.path, variables, missing, false);
  url = url.replace(/\{(?!\{)([^{}]+)\}(?!\})/g, (match, name: string) => {
    const parameter = (request.pathParameters ?? []).find((candidate) => candidate.name === name);
    if (parameter?.active === false) return "";
    const value = parameter?.value || variables[name];
    if (!parameter || value === undefined || value === "") {
      if (parameter?.required) missing.add(name);
      return match;
    }
    missing.delete(name);
    return encodeURIComponent(value);
  });
  const query = (request.queryParameters ?? [])
    .filter((parameter) => parameter.active !== false && parameter.value !== undefined && parameter.value !== "")
    .map((parameter) => `${encodeURIComponent(parameter.name)}=${substitute(parameter.value ?? "", variables, missing)}`)
    .join("&");
  const headers = Object.fromEntries((request.headers ?? [])
    .filter((header) => header.active !== false)
    .map((header) => [header.name, substitute(header.value, variables, missing)]));
  if (request.authentication.mode === "bearer") {
    if (!request.authentication.token?.trim()) {
      return { ok: false, errors: ["Bearer token is required"] };
    }
    const token = substitute(request.authentication.token ?? "", variables, missing).trim();
    if (token === "") return { ok: false, errors: ["Bearer token is required"], missing: [...missing].sort() };
    headers.Authorization = `Bearer ${token}`;
  }
  const body = request.body.type === "json"
    ? substitute(request.body.content ?? "", variables, missing, false)
    : undefined;
  if (missing.size > 0) return { ok: false, errors: ["Request contains unresolved variables"], missing: [...missing].sort() };
  return {
    ok: true,
    value: {
      method: request.method.toUpperCase(),
      url: query ? `${url}${url.includes("?") ? "&" : "?"}${query}` : url,
      headers,
      body,
      authentication: request.authentication,
    },
    url: query ? `${url}${url.includes("?") ? "&" : "?"}${query}` : url,
  };
}
