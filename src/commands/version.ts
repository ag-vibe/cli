import { Command } from "commander";
import { PACKAGE_NAME, PACKAGE_VERSION } from "../app/version";
import { printResult } from "../core/output";
import { resolveContext } from "../app/context";

export function createVersionCommand(): Command {
  const command = new Command("version")
    .description("show CLI version")
    .action((_options: Record<string, never>, actionCommand: Command) => {
      const ctx = resolveContext(actionCommand);
      printResult(ctx, { name: PACKAGE_NAME, version: PACKAGE_VERSION });
    });

  return command;
}
