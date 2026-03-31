import type { Command } from "commander";
import { createApiCommand } from "./api";
import { createAuthCommand } from "./auth";
import { createCompletionCommand } from "./completion";
import { createConfigCommand } from "./config";
import { createMemoCommand } from "./memo";
import { createStatusCommand } from "./status";
import { createTodoCommand } from "./todo";
import { createVersionCommand } from "./version";

export function registerRootCommands(program: Command): void {
  program.addCommand(createAuthCommand());
  program.addCommand(createApiCommand());
  program.addCommand(createMemoCommand());
  program.addCommand(createTodoCommand());
  program.addCommand(createConfigCommand());
  program.addCommand(createStatusCommand());
  program.addCommand(createCompletionCommand());
  program.addCommand(createVersionCommand());
}
