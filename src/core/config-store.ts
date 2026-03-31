import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { homedir } from "node:os";

export type StoredConfig = {
  token?: string;
  apiUrl?: string;
  timeoutMs?: number;
};

function resolveConfigDir(env: NodeJS.ProcessEnv = process.env): string {
  if (env.XDG_CONFIG_HOME) {
    return join(env.XDG_CONFIG_HOME, "agv");
  }
  if (process.platform === "win32") {
    const appData = env.APPDATA ?? join(homedir(), "AppData", "Roaming");
    return join(appData, "agv");
  }
  return join(homedir(), ".config", "agv");
}

function resolveConfigPath(env: NodeJS.ProcessEnv = process.env): string {
  return join(resolveConfigDir(env), "config.json");
}

export function loadStoredConfig(env: NodeJS.ProcessEnv = process.env): StoredConfig {
  const path = resolveConfigPath(env);
  if (!existsSync(path)) {
    return {};
  }
  try {
    const raw = readFileSync(path, "utf-8");
    const parsed = JSON.parse(raw) as StoredConfig;
    return parsed ?? {};
  } catch {
    return {};
  }
}

export function saveStoredConfig(next: StoredConfig, env: NodeJS.ProcessEnv = process.env): void {
  const path = resolveConfigPath(env);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(next, null, 2)}\n`, "utf-8");
}

export function updateStoredConfig(
  patch: Partial<StoredConfig>,
  env: NodeJS.ProcessEnv = process.env,
): StoredConfig {
  const current = loadStoredConfig(env);
  const next = { ...current, ...patch };
  saveStoredConfig(next, env);
  return next;
}

export function clearStoredConfig(
  keys: (keyof StoredConfig)[],
  env: NodeJS.ProcessEnv = process.env,
): StoredConfig {
  const current = loadStoredConfig(env);
  for (const key of keys) {
    delete current[key];
  }
  saveStoredConfig(current, env);
  return current;
}

export function getConfigPath(env: NodeJS.ProcessEnv = process.env): string {
  return resolveConfigPath(env);
}
