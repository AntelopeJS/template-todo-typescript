import { spawnSync } from "node:child_process";

if (process.platform === "win32" && !process.env.PG_TEST_URL) {
  console.log(
    "skipped: the tests need a Linux PostgreSQL container or PG_TEST_URL",
  );
  process.exit(0);
}

const { status } = spawnSync("ajs", ["module", "test", "--timeout", "30000"], {
  stdio: "inherit",
  shell: true,
});
process.exit(status ?? 1);
