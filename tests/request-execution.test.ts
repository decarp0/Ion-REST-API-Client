import { describe, expect, it } from "vitest";
import {
  executeRequest,
  formatExecutionResponse,
  requestCurl,
} from "../src/modules/requests/execution";

const request = {
  id: "health",
  name: "Health",
  method: "GET",
  path: "{{baseUrl}}/health",
  body: { type: "none" as const },
  authentication: { mode: "none" as const },
};

const environment = {
  schemaVersion: "1.0",
  name: "local",
  variables: { baseUrl: "https://example.test" },
};

describe("request execution", () => {
  it("uses fetch transport and preserves the abort signal", async () => {
    const signal = new AbortController().signal;
    const originalFetch = globalThis.fetch;
    let receivedSignal: AbortSignal | undefined;
    globalThis.fetch = async (url, init) => {
      expect(url).toBe("https://example.test/health");
      receivedSignal = init?.signal ?? undefined;
      return new Response("ok", { status: 200, statusText: "OK" });
    };
    try {
      const result = await executeRequest(request, environment, signal);
      expect(receivedSignal).toBe(signal);
      expect(result.body).toBe("ok");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("formats responses and exports curl at the module boundary", () => {
    const result = {
      status: 200,
      statusText: "OK",
      headers: {},
      body: "ok",
      durationMs: 3,
    };
    expect(formatExecutionResponse(result)).toBe("200 OK (3 ms)\n\nok");
    expect(requestCurl(request, environment)).toBe(
      "curl -X GET 'https://example.test/health'",
    );
  });
});
