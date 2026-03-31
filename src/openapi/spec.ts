import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { CliError } from "../core/errors";

export type OpenApiSpec = {
  openapi?: string;
  servers?: { url: string }[];
  paths?: Record<string, Record<string, unknown> & { parameters?: OpenApiParameter[] }>;
};

export type OpenApiParameter = {
  name: string;
  in: "query" | "path" | "header" | "cookie";
  required?: boolean;
};

let cachedSpec: OpenApiSpec | null = null;

function resolveSpecCandidates(env: NodeJS.ProcessEnv = process.env): string[] {
  const here = dirname(fileURLToPath(import.meta.url));
  const candidates: string[] = [];
  if (env.AGV_OPENAPI_PATH) {
    candidates.push(env.AGV_OPENAPI_PATH);
  }
  candidates.push(resolve(here, "../../specs/v1.yaml"));
  return candidates;
}

export function loadOpenApiSpec(env: NodeJS.ProcessEnv = process.env): OpenApiSpec {
  if (cachedSpec) {
    return cachedSpec;
  }

  const candidates = resolveSpecCandidates(env);
  const specPath = candidates.find((candidate) => existsSync(candidate));
  if (!specPath) {
    throw new CliError("OpenAPI spec not found", {
      code: "OPENAPI_SPEC_NOT_FOUND",
      exitCode: 2,
    });
  }

  const raw = readFileSync(specPath, "utf-8");
  try {
    cachedSpec = parse(raw) as OpenApiSpec;
  } catch (error) {
    throw new CliError("Failed to parse OpenAPI spec", {
      code: "OPENAPI_SPEC_INVALID",
      exitCode: 2,
      cause: error,
    });
  }
  return cachedSpec;
}

export function getBasePath(spec: OpenApiSpec): string | undefined {
  const servers = spec.servers ?? [];
  for (const server of servers) {
    if (server.url.startsWith("/")) {
      return normalizePath(server.url);
    }
    try {
      const url = new URL(server.url);
      if (url.pathname && url.pathname !== "/") {
        return normalizePath(url.pathname);
      }
    } catch {
      continue;
    }
  }
  return undefined;
}

export function normalizePath(path: string): string {
  if (!path) {
    return "/";
  }
  const trimmed = path.trim();
  if (trimmed === "/") {
    return "/";
  }
  return trimmed.replace(/\/+$/, "");
}
