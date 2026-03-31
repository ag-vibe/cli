import { Command } from "commander";
import { CliError } from "../core/errors";
import { loadConfig } from "../app/config";
import { resolveContext } from "../app/context";
import { printResult } from "../core/output";
import { clearStoredConfig, getConfigPath, updateStoredConfig } from "../core/config-store";

type ConfigKey = "api-url" | "timeout" | "token";

function normalizeKey(key: string): ConfigKey {
  switch (key) {
    case "api-url":
    case "apiUrl":
    case "api":
      return "api-url";
    case "timeout":
    case "timeout-ms":
      return "timeout";
    case "token":
      return "token";
    default:
      throw new CliError(`Unknown config key: ${key}`, {
        code: "UNKNOWN_CONFIG_KEY",
        exitCode: 2,
      });
  }
}

function formatConfig() {
  const config = loadConfig();
  return {
    apiUrl: config.apiBaseUrl,
    timeoutMs: config.requestTimeoutMs,
    token: config.token ? "***" : null,
    configPath: getConfigPath(),
  };
}

export function createConfigCommand(): Command {
  const command = new Command("config")
    .description("manage CLI configuration")
    .action((_options: Record<string, never>, actionCommand: Command) => {
      const ctx = resolveContext(actionCommand);
      printResult(ctx, formatConfig(), "Config");
    });

  command
    .command("get")
    .description("get a config value")
    .argument("<key>", "api-url | timeout | token")
    .action((key: string, _options: Record<string, never>, actionCommand: Command) => {
      const ctx = resolveContext(actionCommand);
      const normalized = normalizeKey(key);
      const config = formatConfig();
      const mapping = {
        "api-url": config.apiUrl,
        timeout: config.timeoutMs,
        token: config.token,
      };
      printResult(ctx, { [normalized]: mapping[normalized] });
    });

  command
    .command("set")
    .description("set a config value")
    .argument("<key>", "api-url | timeout | token")
    .argument("<value>", "new value")
    .option("--unset", "clear the value")
    .action((key: string, value: string, options: { unset?: boolean }, actionCommand: Command) => {
      const ctx = resolveContext(actionCommand);
      const normalized = normalizeKey(key);

      if (options.unset) {
        clearStoredConfig([
          normalized === "api-url" ? "apiUrl" : normalized === "timeout" ? "timeoutMs" : "token",
        ]);
        printResult(ctx, { [normalized]: null, stored: false });
        return;
      }

      if (normalized === "api-url") {
        updateStoredConfig({ apiUrl: value });
        printResult(ctx, { apiUrl: value, stored: true });
        return;
      }

      if (normalized === "timeout") {
        const timeoutMs = Number.parseInt(value, 10);
        if (!Number.isFinite(timeoutMs)) {
          throw new CliError("timeout must be a number", {
            code: "INVALID_TIMEOUT",
            exitCode: 2,
          });
        }
        updateStoredConfig({ timeoutMs });
        printResult(ctx, { timeoutMs, stored: true });
        return;
      }

      updateStoredConfig({ token: value });
      printResult(ctx, { token: "***", stored: true });
    });

  return command;
}
