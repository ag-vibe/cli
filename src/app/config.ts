import { loadStoredConfig } from "../core/config-store";

export type CliConfig = {
  apiBaseUrl: string;
  requestTimeoutMs: number;
  token?: string;
};

const DEFAULT_API_BASE_URL = "https://allinone.wibus.ren/api/v1";
const DEFAULT_TIMEOUT_MS = 15000;

function normalizeUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

function resolveTimeout(value: string | number | undefined): number | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }
  const parsed = typeof value === "number" ? value : Number.parseInt(String(value), 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): CliConfig {
  const stored = loadStoredConfig(env);
  const rawBaseUrl = env.AGV_API_URL ?? stored.apiUrl ?? DEFAULT_API_BASE_URL;
  const timeout =
    resolveTimeout(env.AGV_TIMEOUT_MS) ?? resolveTimeout(stored.timeoutMs) ?? DEFAULT_TIMEOUT_MS;
  const token = env.AGV_TOKEN ?? stored.token;

  return {
    apiBaseUrl: normalizeUrl(rawBaseUrl),
    requestTimeoutMs: timeout,
    token: token || undefined,
  };
}
