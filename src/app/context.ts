import type { Command } from "commander";
import { loadConfig, type CliConfig } from "./config";
import { createLogger, type Logger } from "../core/logger";

export type ExecutionContext = {
  json: boolean;
  config: CliConfig;
  logger: Logger;
};

type GlobalOptions = {
  json?: boolean;
  apiUrl?: string;
  timeout?: string;
  token?: string;
};

function resolveTimeout(value: string | undefined, fallback: number): number {
  if (!value) {
    return fallback;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function resolveContext(command: Command): ExecutionContext {
  const options = command.optsWithGlobals<GlobalOptions>();
  const baseConfig = loadConfig();
  const config: CliConfig = {
    apiBaseUrl: options.apiUrl ?? baseConfig.apiBaseUrl,
    requestTimeoutMs: resolveTimeout(options.timeout, baseConfig.requestTimeoutMs),
    token: options.token ?? baseConfig.token,
  };
  const json = Boolean(options.json);

  return {
    json,
    config,
    logger: createLogger(json),
  };
}
