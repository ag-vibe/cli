import { Command } from "commander";
import { resolveContext } from "../app/context";
import { printResult } from "../core/output";
import { request } from "../clients/http";
import { parseKeyValuePairs } from "../core/inputs";
import { assertOperation } from "../openapi/registry";

function collectHeaders(values: string[] | undefined): Record<string, string> {
  if (!values || values.length === 0) {
    return {};
  }
  const headers: Record<string, string> = {};
  for (const value of values) {
    const index = value.indexOf(":");
    if (index === -1) {
      continue;
    }
    const key = value.slice(0, index).trim();
    const headerValue = value.slice(index + 1).trim();
    if (key) {
      headers[key] = headerValue;
    }
  }
  return headers;
}

type ApiOptions = {
  method?: string;
  header?: string[];
  field?: string[];
  include?: boolean;
};

export function createApiCommand(): Command {
  const command = new Command("api")
    .description("make a raw API request")
    .argument("<path>", "API path like /memos or full URL")
    .option("-X, --method <method>", "HTTP method", "GET")
    .option("-H, --header <header...>", "add a header (repeatable)")
    .option("-f, --field <field...>", "add JSON field (key=value)")
    .option("-i, --include", "include status and headers")
    .action(async (path: string, options: ApiOptions, actionCommand: Command) => {
      const ctx = resolveContext(actionCommand);
      const headers = collectHeaders(options.header);
      const fields = parseKeyValuePairs(options.field);
      const hasBody = Object.keys(fields).length > 0;
      const method = String(options.method ?? "GET").toUpperCase();

      assertOperation(method, path);

      if (hasBody && !headers["content-type"]) {
        headers["content-type"] = "application/json";
      }

      const result = await request(ctx, {
        method,
        path,
        headers,
        body: hasBody ? JSON.stringify(fields) : undefined,
      });

      if (!result.ok) {
        ctx.logger.warn(`Request failed with status ${result.status}`);
        process.exitCode = 1;
      }

      if (options.include) {
        printResult(
          ctx,
          {
            url: result.url,
            status: result.status,
            ok: result.ok,
            headers: result.headers,
            body: result.bodyJson ?? result.bodyText,
          },
          "Response",
        );
        return;
      }

      printResult(ctx, result.bodyJson ?? result.bodyText);
    });

  return command;
}
