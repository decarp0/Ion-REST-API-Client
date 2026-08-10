import {
  executeRequest as executeApplicationRequest,
  exportCurl,
  fetchTransport,
  TransportResponse,
} from "@/application";
import { Environment, RequestDefinition } from "@/domain";
import { CookieJar } from "@/modules/cookies/jar";
import { fetch as nativeFetch } from "@tauri-apps/plugin-http";

const nativeHttpTransport = {
  async send(request: Parameters<typeof fetchTransport.send>[0]) {
    const response = await nativeFetch(request.url, {
      method: request.method,
      headers: request.headers,
      body: request.body,
      signal: request.signal,
    });
    return {
      status: response.status,
      statusText: response.statusText,
      headers: Object.fromEntries(response.headers.entries()),
      body: await response.text(),
    };
  },
};

export async function executeRequest(
  request: RequestDefinition,
  environment: Environment,
  signal?: AbortSignal,
  cookieJar?: CookieJar,
): Promise<TransportResponse> {
  const transport = "__TAURI_INTERNALS__" in globalThis
    ? nativeHttpTransport
    : fetchTransport;
  return executeApplicationRequest(request, environment, transport, signal, cookieJar);
}

export function requestCurl(
  request: RequestDefinition,
  environment: Environment,
): string {
  return exportCurl(request, environment);
}

export function formatExecutionResponse(result: TransportResponse): string {
  return `${result.status} ${result.statusText} (${result.durationMs} ms)\n\n${result.body}`;
}
