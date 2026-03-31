import { Command } from "commander";
import { resolveContext } from "../app/context";
import { request } from "../clients/http";
import { printResult } from "../core/output";
import { CliError } from "../core/errors";
import { buildPath, getOperation } from "../openapi/registry";

function warnIfFailed(ctx: ReturnType<typeof resolveContext>, status: number, ok: boolean): void {
  if (!ok) {
    ctx.logger.warn(`Request failed with status ${status}`);
    process.exitCode = 1;
  }
}

export function createTodoCommand(): Command {
  const todo = new Command("todo").description("manage todos");

  todo
    .command("list")
    .description("list todos")
    .action(async (_options: Record<string, never>, actionCommand: Command) => {
      const ctx = resolveContext(actionCommand);
      const operation = getOperation("listTodos");
      const result = await request(ctx, {
        method: operation.method,
        path: buildPath(operation.operationId, {}),
      });
      warnIfFailed(ctx, result.status, result.ok);
      printResult(ctx, result.bodyJson ?? result.bodyText, "Todos");
    });

  todo
    .command("add")
    .description("add a todo")
    .argument("<title>", "todo title")
    .option("--description <text>", "description")
    .option("--bucket <bucket>", "later | week | today")
    .action(
      async (
        title: string,
        options: { description?: string; bucket?: string },
        actionCommand: Command,
      ) => {
        const ctx = resolveContext(actionCommand);
        const operation = getOperation("createTodo");
        const payload: Record<string, unknown> = { title };
        if (options.description) {
          payload.description = options.description;
        }
        if (options.bucket) {
          payload.bucket = options.bucket;
        }
        const result = await request(ctx, {
          method: operation.method,
          path: buildPath(operation.operationId, {}),
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        });
        warnIfFailed(ctx, result.status, result.ok);
        printResult(ctx, result.bodyJson ?? result.bodyText, "Todo");
      },
    );

  todo
    .command("update")
    .description("update a todo")
    .argument("<id>", "todo id")
    .option("--title <title>", "new title")
    .option("--description <text>", "description")
    .option("--done <done>", "true | false")
    .option("--bucket <bucket>", "later | week | today")
    .action(
      async (
        id: string,
        options: { title?: string; description?: string; done?: string; bucket?: string },
        actionCommand: Command,
      ) => {
        const ctx = resolveContext(actionCommand);
        const operation = getOperation("updateTodo");
        const payload: Record<string, unknown> = {};
        if (options.title) {
          payload.title = options.title;
        }
        if (options.description) {
          payload.description = options.description;
        }
        if (options.done !== undefined) {
          payload.done = options.done === "true";
        }
        if (options.bucket) {
          payload.bucket = options.bucket;
        }
        if (Object.keys(payload).length === 0) {
          throw new CliError("At least one field is required", {
            code: "TODO_UPDATE_EMPTY",
            exitCode: 2,
          });
        }
        const result = await request(ctx, {
          method: operation.method,
          path: buildPath(operation.operationId, { id }),
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        });
        warnIfFailed(ctx, result.status, result.ok);
        printResult(ctx, result.bodyJson ?? result.bodyText, "Todo");
      },
    );

  todo
    .command("delete")
    .description("delete a todo")
    .argument("<id>", "todo id")
    .action(async (id: string, _options: Record<string, never>, actionCommand: Command) => {
      const ctx = resolveContext(actionCommand);
      const operation = getOperation("deleteTodo");
      const result = await request(ctx, {
        method: operation.method,
        path: buildPath(operation.operationId, { id }),
      });
      warnIfFailed(ctx, result.status, result.ok);
      printResult(ctx, { status: result.status, ok: result.ok }, "Deleted");
    });

  return todo;
}
