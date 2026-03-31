import { CliError } from "../core/errors";
import {
  getBasePath,
  loadOpenApiSpec,
  normalizePath,
  type OpenApiParameter,
  type OpenApiSpec,
} from "./spec";

export type OperationInfo = {
  operationId: string;
  method: string;
  path: string;
  parameters: OpenApiParameter[];
};

const HTTP_METHODS = new Set(["get", "post", "put", "patch", "delete", "head", "options"]);

let cachedOperations: OperationInfo[] | null = null;

function buildOperations(spec: OpenApiSpec): OperationInfo[] {
  const operations: OperationInfo[] = [];
  const paths = spec.paths ?? {};

  for (const [path, pathItem] of Object.entries(paths)) {
    const pathParameters = (pathItem as { parameters?: OpenApiParameter[] }).parameters ?? [];
    for (const [method, operation] of Object.entries(pathItem)) {
      if (!HTTP_METHODS.has(method)) {
        continue;
      }
      const op = operation as { operationId?: string; parameters?: OpenApiParameter[] };
      const operationId = op.operationId ?? `${method} ${path}`;
      const parameters = [...pathParameters, ...(op.parameters ?? [])];
      operations.push({
        operationId,
        method: method.toUpperCase(),
        path,
        parameters,
      });
    }
  }

  return operations;
}

function getOperations(): OperationInfo[] {
  if (cachedOperations) {
    return cachedOperations;
  }
  const spec = loadOpenApiSpec();
  cachedOperations = buildOperations(spec);
  return cachedOperations;
}

export function getOperation(operationId: string): OperationInfo {
  const operations = getOperations();
  const match = operations.find((op) => op.operationId === operationId);
  if (!match) {
    throw new CliError(`Unknown operationId: ${operationId}`, {
      code: "OPENAPI_OPERATION_NOT_FOUND",
      exitCode: 2,
    });
  }
  return match;
}

function toSegments(path: string): string[] {
  return normalizePath(path)
    .split("/")
    .filter((segment) => segment.length > 0);
}

function matchPathTemplate(
  template: string,
  actual: string,
): { ok: boolean; params: Record<string, string> } {
  const templateSegments = toSegments(template);
  const actualSegments = toSegments(actual);
  if (templateSegments.length !== actualSegments.length) {
    return { ok: false, params: {} };
  }
  const params: Record<string, string> = {};
  for (let i = 0; i < templateSegments.length; i += 1) {
    const templateSegment = templateSegments[i];
    const actualSegment = actualSegments[i];
    if (templateSegment.startsWith("{") && templateSegment.endsWith("}")) {
      const key = templateSegment.slice(1, -1);
      params[key] = actualSegment;
      continue;
    }
    if (templateSegment !== actualSegment) {
      return { ok: false, params: {} };
    }
  }
  return { ok: true, params };
}

function normalizeInputPath(path: string): string {
  let pathname = path;
  try {
    if (path.startsWith("http://") || path.startsWith("https://")) {
      pathname = new URL(path).pathname;
    }
  } catch {
    pathname = path;
  }

  const [rawPath] = pathname.split("?");
  const spec = loadOpenApiSpec();
  const basePath = getBasePath(spec);
  const cleaned = normalizePath(rawPath);
  if (basePath && cleaned.startsWith(basePath)) {
    const stripped = cleaned.slice(basePath.length);
    return stripped ? normalizePath(stripped) : "/";
  }
  return cleaned || "/";
}

export function findOperation(method: string, path: string): OperationInfo | null {
  const operations = getOperations();
  const normalizedPath = normalizeInputPath(path);
  const methodUpper = method.toUpperCase();
  for (const operation of operations) {
    if (operation.method !== methodUpper) {
      continue;
    }
    const match = matchPathTemplate(operation.path, normalizedPath);
    if (match.ok) {
      return operation;
    }
  }
  return null;
}

export function assertOperation(method: string, path: string): OperationInfo {
  const operation = findOperation(method, path);
  if (!operation) {
    throw new CliError(`API path not found in OpenAPI spec: ${method.toUpperCase()} ${path}`, {
      code: "OPENAPI_PATH_NOT_FOUND",
      exitCode: 2,
    });
  }
  return operation;
}

export function buildPath(operationId: string, params: Record<string, string | number>): string {
  const operation = getOperation(operationId);
  const pathParams = operation.parameters.filter((param) => param.in === "path");
  let path = operation.path;
  for (const param of pathParams) {
    const value = params[param.name];
    if (value === undefined || value === null || value === "") {
      throw new CliError(`Missing path parameter: ${param.name}`, {
        code: "OPENAPI_PATH_PARAM_MISSING",
        exitCode: 2,
      });
    }
    path = path.replace(`{${param.name}}`, encodeURIComponent(String(value)));
  }
  return path;
}
