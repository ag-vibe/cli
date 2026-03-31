import { expect, test } from "vite-plus/test";
import { renderHuman } from "../src/core/output";
import { buildQuery } from "../src/core/query";
import { deriveExcerpt, maskToken } from "../src/core/strings";
import { parseKeyValuePairs } from "../src/core/inputs";

test("renderHuman formats objects", () => {
  expect(renderHuman({ name: "agv", version: "0.1.0" })).toBe("name: agv\nversion: 0.1.0");
});

test("buildQuery builds URL params", () => {
  expect(buildQuery({ q: "hello", limit: 10 })).toBe("?q=hello&limit=10");
});

test("maskToken masks long tokens", () => {
  expect(maskToken("abcdefghijklmnopqrstuvwxyz")).toBe("abcd...wxyz");
});

test("deriveExcerpt trims long text", () => {
  expect(deriveExcerpt("hello", 3)).toBe("hel...");
});

test("parseKeyValuePairs parses fields", () => {
  expect(parseKeyValuePairs(["count=3", "done=true", "name=ok"])).toEqual({
    count: 3,
    done: true,
    name: "ok",
  });
});
