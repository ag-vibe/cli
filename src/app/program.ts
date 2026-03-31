import { Command } from "commander";
import { PACKAGE_VERSION } from "./version";
import { registerRootCommands } from "../commands/root";

export function createProgram(): Command {
  const program = new Command();

  program
    .name("agv")
    .description("CLI for ag-vibe allinone API")
    .version(PACKAGE_VERSION, "-v, --version", "show version")
    .option("--json", "output machine-readable JSON")
    .option("--api-url <url>", "override API base URL")
    .option("--timeout <ms>", "override request timeout in ms")
    .option("--token <token>", "override auth token");

  registerRootCommands(program);

  return program;
}
