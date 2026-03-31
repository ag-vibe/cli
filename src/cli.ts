#!/usr/bin/env node
import { runCli } from "./app/run";
import { handleError } from "./core/handle-error";
import { detectJsonFlag } from "./core/argv";

runCli().catch((error) => {
  handleError(error, { json: detectJsonFlag(process.argv) });
});
