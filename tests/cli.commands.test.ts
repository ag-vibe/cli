import { expect, test } from "vite-plus/test";
import { createTempConfigDir, runCliWithEnv, startTestServer } from "./helpers";

function parseJsonOutput(output: string) {
  return JSON.parse(output.trim());
}

test("auth login/status/logout flow", async () => {
  const configDir = createTempConfigDir();
  const env = { XDG_CONFIG_HOME: configDir.path };

  const login = await runCliWithEnv(
    ["--json", "auth", "login", "--token", "secret-token-1234"],
    env,
  );

  expect(login.exitCode).toBeUndefined();
  const loginPayload = parseJsonOutput(login.stdout);
  expect(loginPayload.token).toBe("secr...1234");
  expect(loginPayload.stored).toBe(true);

  const status = await runCliWithEnv(["--json", "auth", "status"], env);
  const statusPayload = parseJsonOutput(status.stdout);
  expect(statusPayload.authenticated).toBe(true);
  expect(statusPayload.source).toBe("config");

  const logout = await runCliWithEnv(["--json", "auth", "logout"], env);
  const logoutPayload = parseJsonOutput(logout.stdout);
  expect(logoutPayload.stored).toBe(false);

  const statusAfter = await runCliWithEnv(["--json", "auth", "status"], env);
  const statusAfterPayload = parseJsonOutput(statusAfter.stdout);
  expect(statusAfterPayload.authenticated).toBe(false);

  configDir.cleanup();
});

test("api command sends auth header and JSON fields", async () => {
  const server = await startTestServer();
  const configDir = createTempConfigDir();
  const env = {
    XDG_CONFIG_HOME: configDir.path,
    AGV_API_URL: server.baseUrl,
    AGV_TOKEN: "token-abc",
  };

  const result = await runCliWithEnv(
    ["--json", "api", "/memos", "-X", "POST", "-f", "title=hello"],
    env,
  );

  const payload = parseJsonOutput(result.stdout);
  expect(payload.id).toBe("memo-2");
  expect(payload.title).toBe("hello");

  const request = server.requests[0];
  expect(request.method).toBe("POST");
  expect(request.path).toBe("/api/v1/memos");
  expect(request.headers.authorization).toBe("Bearer token-abc");
  expect(request.bodyJson).toEqual({ title: "hello" });

  await server.close();
  configDir.cleanup();
});

test("memo create builds payload and memo list uses query", async () => {
  const server = await startTestServer();
  const configDir = createTempConfigDir();
  const env = {
    XDG_CONFIG_HOME: configDir.path,
    AGV_API_URL: server.baseUrl,
    AGV_TOKEN: "token-memo",
  };

  await runCliWithEnv(
    [
      "--json",
      "memo",
      "create",
      "--content",
      '{"text":"hello"}',
      "--plain-text",
      "hello",
      "--tag",
      "demo",
    ],
    env,
  );

  const createRequest = server.requests[0];
  expect(createRequest.method).toBe("POST");
  expect(createRequest.bodyJson).toEqual({
    content: { text: "hello" },
    plainText: "hello",
    excerpt: "hello",
    tags: ["demo"],
    references: [],
  });

  await runCliWithEnv(
    [
      "--json",
      "memo",
      "list",
      "--query",
      "hi",
      "--tag",
      "demo",
      "--state",
      "active",
      "--limit",
      "20",
      "--offset",
      "5",
    ],
    env,
  );

  const listRequest = server.requests[1];
  const params = new URLSearchParams(listRequest.search);
  expect(listRequest.method).toBe("GET");
  expect(listRequest.path).toBe("/api/v1/memos");
  expect(params.get("q")).toBe("hi");
  expect(params.get("tag")).toBe("demo");
  expect(params.get("state")).toBe("active");
  expect(params.get("limit")).toBe("20");
  expect(params.get("offset")).toBe("5");

  await server.close();
  configDir.cleanup();
});

test("todo update sends boolean fields", async () => {
  const server = await startTestServer();
  const configDir = createTempConfigDir();
  const env = {
    XDG_CONFIG_HOME: configDir.path,
    AGV_API_URL: server.baseUrl,
    AGV_TOKEN: "token-todo",
  };

  await runCliWithEnv(
    ["--json", "todo", "update", "todo-1", "--done", "false", "--title", "x"],
    env,
  );

  const updateRequest = server.requests[0];
  expect(updateRequest.method).toBe("PATCH");
  expect(updateRequest.path).toBe("/api/v1/todos/todo-1");
  expect(updateRequest.bodyJson).toEqual({
    done: false,
    title: "x",
  });

  await server.close();
  configDir.cleanup();
});

test("config set/get persists values", async () => {
  const configDir = createTempConfigDir();
  const env = { XDG_CONFIG_HOME: configDir.path };

  await runCliWithEnv(["--json", "config", "set", "api-url", "http://example.com/api"], env);
  await runCliWithEnv(["--json", "config", "set", "timeout", "12345"], env);

  const apiUrl = await runCliWithEnv(["--json", "config", "get", "api-url"], env);
  const timeout = await runCliWithEnv(["--json", "config", "get", "timeout"], env);

  const apiPayload = parseJsonOutput(apiUrl.stdout);
  const timeoutPayload = parseJsonOutput(timeout.stdout);

  expect(apiPayload["api-url"]).toBe("http://example.com/api");
  expect(timeoutPayload.timeout).toBe(12345);

  configDir.cleanup();
});

test("api rejects unknown path from spec", async () => {
  const configDir = createTempConfigDir();
  const env = { XDG_CONFIG_HOME: configDir.path };

  const result = await runCliWithEnv(["--json", "api", "/unknown", "-X", "GET"], env);
  expect(result.exitCode).toBe(2);

  const errorPayload = parseJsonOutput(result.stderr);
  expect(errorPayload.error.code).toBe("OPENAPI_PATH_NOT_FOUND");

  configDir.cleanup();
});
