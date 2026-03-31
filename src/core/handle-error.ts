import { CommanderError } from "commander";
import { CliError } from "./errors";

function writeError(json: boolean, message: string, code?: string): void {
  if (json) {
    const payload = {
      error: {
        message,
        code: code ?? "UNKNOWN",
      },
    };
    process.stderr.write(`${JSON.stringify(payload, null, 2)}\n`);
    return;
  }
  if (code) {
    process.stderr.write(`[${code}] ${message}\n`);
    return;
  }
  process.stderr.write(`${message}\n`);
}

export function handleError(error: unknown, options?: { json?: boolean }): void {
  const json = Boolean(options?.json);

  if (error instanceof CliError) {
    writeError(json, error.message, error.code);
    process.exitCode = error.exitCode;
    return;
  }

  if (error instanceof CommanderError) {
    writeError(json, error.message, "COMMAND_ERROR");
    process.exitCode = error.exitCode ?? 1;
    return;
  }

  if (error instanceof Error) {
    writeError(json, error.message, "UNEXPECTED_ERROR");
    process.exitCode = 1;
    return;
  }

  writeError(json, "Unknown error", "UNEXPECTED_ERROR");
  process.exitCode = 1;
}
