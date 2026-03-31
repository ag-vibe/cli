export function detectJsonFlag(argv: string[]): boolean {
  return argv.includes("--json");
}
