import { readFileSync } from "node:fs";
import { CliError } from "./errors";

export function parseKeyValuePairs(values: string[] | undefined): Record<string, unknown> {
  if (!values || values.length === 0) {
    return {};
  }
  const payload: Record<string, unknown> = {};
  for (const entry of values) {
    const index = entry.indexOf("=");
    if (index === -1) {
      throw new CliError(`Invalid field '${entry}', expected key=value`, {
        code: "INVALID_FIELD",
        exitCode: 2,
      });
    }
    const key = entry.slice(0, index).trim();
    const rawValue = entry.slice(index + 1).trim();
    if (!key) {
      continue;
    }
    payload[key] = coerceValue(rawValue);
  }
  return payload;
}

export function parseJsonInput(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch (error) {
    throw new CliError("Invalid JSON input", {
      code: "INVALID_JSON",
      exitCode: 2,
      cause: error,
    });
  }
}

export function parseJsonFile(path: string): unknown {
  try {
    const raw = readFileSync(path, "utf-8");
    return JSON.parse(raw);
  } catch (error) {
    throw new CliError(`Failed to read JSON file: ${path}`, {
      code: "INVALID_JSON_FILE",
      exitCode: 2,
      cause: error,
    });
  }
}

export async function readStdinText(): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    process.stdin.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    process.stdin.on("end", () => resolve(Buffer.concat(chunks).toString("utf-8").trim()));
    process.stdin.on("error", reject);
  });
}

function coerceValue(value: string): unknown {
  if (value === "true") {
    return true;
  }
  if (value === "false") {
    return false;
  }
  if (value === "null") {
    return null;
  }
  const numberValue = Number(value);
  if (!Number.isNaN(numberValue) && value.trim() !== "") {
    return numberValue;
  }
  return value;
}
