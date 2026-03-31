export class CliError extends Error {
  readonly code: string;
  readonly exitCode: number;

  constructor(
    message: string,
    options?: {
      code?: string;
      exitCode?: number;
      cause?: unknown;
    },
  ) {
    super(message);
    this.name = "CliError";
    this.code = options?.code ?? "CLI_ERROR";
    this.exitCode = options?.exitCode ?? 1;
    if (options?.cause) {
      (this as { cause?: unknown }).cause = options.cause;
    }
  }
}
