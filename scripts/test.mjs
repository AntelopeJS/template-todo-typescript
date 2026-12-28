import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import core from "@antelopejs/core/package.json" with { type: "json" };

const { GITHUB_ACTIONS, PG_TEST_URL } = process.env;
if (process.platform === "win32" && GITHUB_ACTIONS && !PG_TEST_URL) {
  console.log(
    "skipped: Docker on a Windows runner cannot start the Linux PostgreSQL container; set PG_TEST_URL",
  );
  process.exit(0);
}

const ajs = new URL(
  core.bin.ajs,
  import.meta.resolve("@antelopejs/core/package.json"),
);
const { status } = spawnSync(
  process.execPath,
  [
    fileURLToPath(ajs),
    "module",
    "test",
    "--timeout",
    "30000",
    ...process.argv.slice(2),
  ],
  { stdio: "inherit" },
);
process.exit(status ?? 1);
