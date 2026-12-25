import assert from "node:assert";
import { spawnSync } from "node:child_process";

function compose(...args: string[]) {
  return spawnSync("docker", ["compose", ...args], { encoding: "utf8" });
}

describe("compose.yaml", () => {
  it("publishes PostgreSQL on the local machine only, not on every network interface", function () {
    if (compose("version").status !== 0) {
      this.skip();
    }
    const config = compose("-f", "compose.yaml", "config");
    assert.strictEqual(config.status, 0, config.stderr);
    assert.match(config.stdout, /host_ip: 127\.0\.0\.1\n\s+target: 5432\n/);
  });
});
