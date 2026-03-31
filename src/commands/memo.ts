import { Command } from "commander";
import { resolveContext } from "../app/context";
import { request } from "../clients/http";
import { printResult } from "../core/output";
import { buildQuery } from "../core/query";
import { CliError } from "../core/errors";
import { parseJsonFile, parseJsonInput } from "../core/inputs";
import { deriveExcerpt } from "../core/strings";
import { buildPath, getOperation } from "../openapi/registry";

type MemoState = "active" | "archived";

type MemoPayloadOptions = {
  content?: string;
  contentFile?: string;
  plainText?: string;
  excerpt?: string;
  tag?: string[];
  reference?: string[];
  state?: MemoState;
};

type MemoListOptions = {
  query?: string;
  tag?: string;
  state?: MemoState;
  limit?: string;
  offset?: string;
};

function warnIfFailed(ctx: ReturnType<typeof resolveContext>, status: number, ok: boolean): void {
  if (!ok) {
    ctx.logger.warn(`Request failed with status ${status}`);
    process.exitCode = 1;
  }
}

function resolveContent(options: MemoPayloadOptions): unknown {
  if (options.contentFile) {
    return parseJsonFile(options.contentFile);
  }
  if (options.content) {
    return parseJsonInput(options.content);
  }
  throw new CliError("memo content is required", {
    code: "MEMO_CONTENT_REQUIRED",
    exitCode: 2,
  });
}

function resolvePlainText(options: MemoPayloadOptions): string {
  if (!options.plainText) {
    throw new CliError("plain text is required", {
      code: "MEMO_PLAIN_TEXT_REQUIRED",
      exitCode: 2,
    });
  }
  return options.plainText;
}

function resolveTags(options: MemoPayloadOptions): string[] {
  return options.tag ?? [];
}

function resolveReferences(options: MemoPayloadOptions): string[] {
  return options.reference ?? [];
}

function buildPayload(options: MemoPayloadOptions, includeState: boolean): Record<string, unknown> {
  const plainText = resolvePlainText(options);
  const payload: Record<string, unknown> = {
    content: resolveContent(options),
    plainText,
    excerpt: options.excerpt ?? deriveExcerpt(plainText),
    tags: resolveTags(options),
    references: resolveReferences(options),
  };
  if (includeState && options.state) {
    payload.state = options.state;
  }
  return payload;
}

export function createMemoCommand(): Command {
  const memo = new Command("memo").description("manage memos");

  memo
    .command("list")
    .description("list memos")
    .option("-q, --query <query>", "search query")
    .option("--tag <tag>", "filter by tag")
    .option("--state <state>", "active | archived")
    .option("--limit <limit>", "limit", "50")
    .option("--offset <offset>", "offset", "0")
    .action(async (options: MemoListOptions, actionCommand: Command) => {
      const ctx = resolveContext(actionCommand);
      const operation = getOperation("listMemos");
      const limit = Number.parseInt(options.limit ?? "50", 10);
      const offset = Number.parseInt(options.offset ?? "0", 10);
      const query = buildQuery({
        q: options.query,
        tag: options.tag,
        state: options.state,
        limit,
        offset,
      });
      const result = await request(ctx, {
        method: operation.method,
        path: `${buildPath(operation.operationId, {})}${query}`,
      });
      warnIfFailed(ctx, result.status, result.ok);
      printResult(ctx, result.bodyJson ?? result.bodyText, "Memos");
    });

  memo
    .command("view")
    .description("view memo by id")
    .argument("<id>", "memo id")
    .action(async (id: string, _options: Record<string, never>, actionCommand: Command) => {
      const ctx = resolveContext(actionCommand);
      const operation = getOperation("getMemo");
      const result = await request(ctx, {
        method: operation.method,
        path: buildPath(operation.operationId, { id }),
      });
      warnIfFailed(ctx, result.status, result.ok);
      printResult(ctx, result.bodyJson ?? result.bodyText, "Memo");
    });

  memo
    .command("create")
    .description("create a memo")
    .option("--content <json>", "memo content JSON")
    .option("--content-file <path>", "memo content JSON file")
    .option("--plain-text <text>", "plain text")
    .option("--excerpt <text>", "excerpt")
    .option("--tag <tag...>", "tags")
    .option("--reference <id...>", "reference ids")
    .action(async (options: MemoPayloadOptions, actionCommand: Command) => {
      const ctx = resolveContext(actionCommand);
      const operation = getOperation("createMemo");
      const payload = buildPayload(options, false);
      const result = await request(ctx, {
        method: operation.method,
        path: buildPath(operation.operationId, {}),
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      warnIfFailed(ctx, result.status, result.ok);
      printResult(ctx, result.bodyJson ?? result.bodyText, "Memo");
    });

  memo
    .command("update")
    .description("update a memo")
    .argument("<id>", "memo id")
    .option("--content <json>", "memo content JSON")
    .option("--content-file <path>", "memo content JSON file")
    .option("--plain-text <text>", "plain text")
    .option("--excerpt <text>", "excerpt")
    .option("--tag <tag...>", "tags")
    .option("--reference <id...>", "reference ids")
    .option("--state <state>", "active | archived")
    .action(async (id: string, options: MemoPayloadOptions, actionCommand: Command) => {
      const ctx = resolveContext(actionCommand);
      const operation = getOperation("updateMemo");
      const payload = buildPayload(options, true);
      const result = await request(ctx, {
        method: operation.method,
        path: buildPath(operation.operationId, { id }),
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      warnIfFailed(ctx, result.status, result.ok);
      printResult(ctx, result.bodyJson ?? result.bodyText, "Memo");
    });

  memo
    .command("delete")
    .description("delete a memo")
    .argument("<id>", "memo id")
    .action(async (id: string, _options: Record<string, never>, actionCommand: Command) => {
      const ctx = resolveContext(actionCommand);
      const operation = getOperation("deleteMemo");
      const result = await request(ctx, {
        method: operation.method,
        path: buildPath(operation.operationId, { id }),
      });
      warnIfFailed(ctx, result.status, result.ok);
      printResult(ctx, { status: result.status, ok: result.ok }, "Deleted");
    });

  memo
    .command("backlinks")
    .description("list memo backlinks")
    .argument("<id>", "memo id")
    .action(async (id: string, _options: Record<string, never>, actionCommand: Command) => {
      const ctx = resolveContext(actionCommand);
      const operation = getOperation("listMemoBacklinks");
      const result = await request(ctx, {
        method: operation.method,
        path: buildPath(operation.operationId, { id }),
      });
      warnIfFailed(ctx, result.status, result.ok);
      printResult(ctx, result.bodyJson ?? result.bodyText, "Backlinks");
    });

  return memo;
}
