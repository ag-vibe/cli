import { createProgram } from "./program";
import { handleError } from "../core/handle-error";
import { detectJsonFlag } from "../core/argv";

export async function runCli(argv: string[] = process.argv): Promise<void> {
  const program = createProgram();
  program.exitOverride();

  try {
    await program.parseAsync(argv);
  } catch (error) {
    handleError(error, { json: detectJsonFlag(argv) });
  }
}
