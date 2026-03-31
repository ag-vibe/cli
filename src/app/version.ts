import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

type PackageJson = {
  name?: string;
  version?: string;
};

const here = dirname(fileURLToPath(import.meta.url));
const candidates = [resolve(here, "../../package.json"), resolve(here, "../package.json")];

const packagePath = candidates.find((candidate) => existsSync(candidate));
const rawPackageJson = packagePath ? readFileSync(packagePath, "utf-8") : "{}";
const packageJson = JSON.parse(rawPackageJson) as PackageJson;

export const PACKAGE_NAME = packageJson.name ?? "agv";
export const PACKAGE_VERSION = packageJson.version ?? "0.0.0";
