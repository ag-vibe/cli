import { Command } from "commander";
import { resolveContext } from "../app/context";
import { printResult } from "../core/output";
import { request } from "../clients/http";
import { buildPath, getOperation } from "../openapi/registry";

export function createStatusCommand(): Command {
  const command = new Command("status")
    .description("show API status")
    .action(async (_options: Record<string, never>, actionCommand: Command) => {
      const ctx = resolveContext(actionCommand);
      const operation = getOperation("getCounter");
      const result = await request(ctx, {
        method: operation.method,
        path: buildPath(operation.operationId, {}),
      });
      if (!result.ok) {
        ctx.logger.warn(`Request failed with status ${result.status}`);
        process.exitCode = 1;
      }
      const counter = result.bodyJson ?? result.bodyText;
      printResult(ctx, {
        apiUrl: ctx.config.apiBaseUrl,
        authenticated: Boolean(ctx.config.token),
        counter,
      });
    });

  return command;
}
