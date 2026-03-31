import type { ExecutionContext } from "../app/context";

function formatValue(value: unknown): string {
  if (value === null) {
    return "null";
  }
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return JSON.stringify(value, null, 2);
}

export function renderHuman(data: unknown): string {
  if (data === null || data === undefined) {
    return String(data);
  }
  if (Array.isArray(data)) {
    if (data.length === 0) {
      return "[]";
    }
    return data.map((item) => formatValue(item)).join("\n");
  }
  if (typeof data === "object") {
    const entries = Object.entries(data as Record<string, unknown>);
    if (entries.length === 0) {
      return "{}";
    }
    return entries.map(([key, value]) => `${key}: ${formatValue(value)}`).join("\n");
  }
  return formatValue(data);
}

export function printResult(ctx: ExecutionContext, data: unknown, heading?: string): void {
  if (ctx.json) {
    process.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
    return;
  }
  if (heading) {
    process.stdout.write(`${heading}\n`);
  }
  process.stdout.write(`${renderHuman(data)}\n`);
}
