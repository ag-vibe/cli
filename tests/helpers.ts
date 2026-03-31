import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runCli } from "../src/app/run";

export type RecordedRequest = {
  method: string;
  path: string;
  search: string;
  headers: Record<string, string | string[] | undefined>;
  bodyText: string;
  bodyJson: unknown;
};

export function createTempConfigDir(): { path: string; cleanup: () => void } {
  const dir = mkdtempSync(join(tmpdir(), "agv-cli-"));
  return {
    path: dir,
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  };
}

async function readRequestBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf-8")));
    req.on("error", reject);
  });
}

function jsonResponse(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify(payload));
}

function emptyResponse(res: ServerResponse, status: number): void {
  res.statusCode = status;
  res.end();
}

export async function startTestServer(): Promise<{
  baseUrl: string;
  requests: RecordedRequest[];
  close: () => Promise<void>;
}> {
  const requests: RecordedRequest[] = [];

  const server = createServer(async (req, res) => {
    if (!req.url || !req.method) {
      res.statusCode = 400;
      res.end();
      return;
    }

    const url = new URL(req.url, `http://${req.headers.host}`);
    const bodyText = await readRequestBody(req);
    let bodyJson: unknown = null;
    if (bodyText) {
      try {
        bodyJson = JSON.parse(bodyText);
      } catch {
        bodyJson = null;
      }
    }

    requests.push({
      method: req.method,
      path: url.pathname,
      search: url.search,
      headers: req.headers,
      bodyText,
      bodyJson,
    });

    const { pathname } = url;

    if (req.method === "GET" && pathname === "/api/v1/counter") {
      jsonResponse(res, 200, [{ count: 1 }]);
      return;
    }

    if (req.method === "GET" && pathname === "/api/v1/memos") {
      jsonResponse(res, 200, [
        {
          id: "memo-1",
          plainText: "hello",
          excerpt: "hello",
          state: "active",
          tags: ["demo"],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ]);
      return;
    }

    if (req.method === "POST" && pathname === "/api/v1/memos") {
      jsonResponse(res, 201, {
        id: "memo-2",
        ...(bodyJson as Record<string, unknown> | null),
      });
      return;
    }

    if (req.method === "PATCH" && pathname.startsWith("/api/v1/memos/")) {
      jsonResponse(res, 200, {
        id: pathname.split("/").pop(),
        ...(bodyJson as Record<string, unknown> | null),
      });
      return;
    }

    if (req.method === "GET" && pathname.endsWith("/backlinks")) {
      jsonResponse(res, 200, []);
      return;
    }

    if (req.method === "DELETE" && pathname.startsWith("/api/v1/memos/")) {
      emptyResponse(res, 204);
      return;
    }

    if (req.method === "GET" && pathname === "/api/v1/todos") {
      jsonResponse(res, 200, []);
      return;
    }

    if (req.method === "POST" && pathname === "/api/v1/todos") {
      jsonResponse(res, 201, {
        id: "todo-1",
        ...(bodyJson as Record<string, unknown> | null),
      });
      return;
    }

    if (req.method === "PATCH" && pathname.startsWith("/api/v1/todos/")) {
      jsonResponse(res, 200, {
        id: pathname.split("/").pop(),
        ...(bodyJson as Record<string, unknown> | null),
      });
      return;
    }

    if (req.method === "DELETE" && pathname.startsWith("/api/v1/todos/")) {
      emptyResponse(res, 204);
      return;
    }

    if (req.method === "GET" && pathname === "/api/v1/memos" && url.searchParams.has("q")) {
      jsonResponse(res, 200, []);
      return;
    }

    jsonResponse(res, 404, { error: "not_found" });
  });

  await new Promise<void>((resolve) => server.listen(0, resolve));

  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Failed to start server");
  }

  return {
    baseUrl: `http://127.0.0.1:${address.port}/api/v1`,
    requests,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

export async function runCliWithEnv(
  args: string[],
  env: Record<string, string>,
): Promise<{
  stdout: string;
  stderr: string;
  exitCode: number | undefined;
}> {
  const originalEnv = { ...process.env };
  const originalStdout = process.stdout.write.bind(process.stdout);
  const originalStderr = process.stderr.write.bind(process.stderr);
  let stdout = "";
  let stderr = "";

  process.env = { ...process.env, ...env };
  process.exitCode = undefined;
  process.stdout.write = ((chunk: string | Uint8Array) => {
    stdout += chunk.toString();
    return true;
  }) as typeof process.stdout.write;
  process.stderr.write = ((chunk: string | Uint8Array) => {
    stderr += chunk.toString();
    return true;
  }) as typeof process.stderr.write;

  try {
    await runCli(["node", "agv", ...args]);
  } finally {
    process.stdout.write = originalStdout;
    process.stderr.write = originalStderr;
    process.env = originalEnv;
  }

  return { stdout, stderr, exitCode: process.exitCode };
}
