import { Command } from "commander";
import { CliError } from "../core/errors";
import { readStdinText } from "../core/inputs";
import {
  clearStoredConfig,
  getConfigPath,
  loadStoredConfig,
  updateStoredConfig,
} from "../core/config-store";
import { maskToken } from "../core/strings";
import { printResult } from "../core/output";
import { resolveContext } from "../app/context";

export function createAuthCommand(): Command {
  const auth = new Command("auth").description("manage authentication");

  auth
    .command("login")
    .description("store an auth token")
    .option("-t, --token <token>", "auth token")
    .option("--stdin", "read token from stdin")
    .action(async (options: { token?: string; stdin?: boolean }, actionCommand: Command) => {
      const ctx = resolveContext(actionCommand);
      let token = options.token as string | undefined;
      if (!token && options.stdin) {
        token = await readStdinText();
      }
      if (!token) {
        token = ctx.config.token;
      }
      if (!token) {
        throw new CliError("Token is required", {
          code: "TOKEN_REQUIRED",
          exitCode: 2,
        });
      }
      updateStoredConfig({ token });
      printResult(ctx, { token: maskToken(token), stored: true });
    });

  auth
    .command("status")
    .description("show auth status")
    .action((_options: Record<string, never>, actionCommand: Command) => {
      const ctx = resolveContext(actionCommand);
      const stored = loadStoredConfig();
      const token = ctx.config.token;
      printResult(ctx, {
        authenticated: Boolean(token),
        token: token ? maskToken(token) : null,
        source: token === stored.token ? "config" : token ? "env" : "none",
        configPath: getConfigPath(),
      });
    });

  auth
    .command("logout")
    .description("remove stored auth token")
    .action((_options: Record<string, never>, actionCommand: Command) => {
      const ctx = resolveContext(actionCommand);
      clearStoredConfig(["token"]);
      printResult(ctx, { token: null, stored: false });
    });

  return auth;
}
