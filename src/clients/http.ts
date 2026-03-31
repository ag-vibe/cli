import { CliError } from "../core/errors";
import type { ExecutionContext } from "../app/context";

export type HttpResult = {
  url: string;
  status: number;
  ok: boolean;
  headers: Record<string, string>;
  bodyText: string;
  bodyJson?: unknown;
};

export type RequestInput = {
  method: string;
  path: string;
  headers?: Record<string, string>;
  body?: string;
};

function buildUrl(baseUrl: string, path: string): string {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  if (path.startsWith("/")) {
    return `${baseUrl}${path}`;
  }
  return `${baseUrl}/${path}`;
}

function normalizeHeaders(headers: Headers): Record<string, string> {
  const record: Record<string, string> = {};
  for (const [key, value] of headers.entries()) {
    record[key] = value;
  }
  return record;
}

function buildHeaders(
  ctx: ExecutionContext,
  headers: Record<string, string> | undefined,
): Record<string, string> | undefined {
  const merged: Record<string, string> = { ...headers };
  if (ctx.config.token && !merged.authorization && !merged.Authorization) {
    merged.Authorization = `Bearer ${ctx.config.token}`;
  }
  return Object.keys(merged).length > 0 ? merged : undefined;
}

export async function request(ctx: ExecutionContext, input: RequestInput): Promise<HttpResult> {
  const url = buildUrl(ctx.config.apiBaseUrl, input.path);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), ctx.config.requestTimeoutMs);

  try {
    const response = await fetch(url, {
      method: input.method.toUpperCase(),
      headers: buildHeaders(ctx, input.headers),
      body: input.body,
      signal: controller.signal,
    });

    const bodyText = await response.text();
    const headers = normalizeHeaders(response.headers);
    let bodyJson: unknown;

    if (bodyText) {
      try {
        bodyJson = JSON.parse(bodyText);
      } catch {
        bodyJson = undefined;
      }
    }

    return {
      url,
      status: response.status,
      ok: response.ok,
      headers,
      bodyText,
      bodyJson,
    };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new CliError("Request timed out", {
        code: "REQUEST_TIMEOUT",
        exitCode: 2,
        cause: error,
      });
    }
    throw new CliError("Request failed", {
      code: "REQUEST_FAILED",
      exitCode: 2,
      cause: error,
    });
  } finally {
    clearTimeout(timeoutId);
  }
}
