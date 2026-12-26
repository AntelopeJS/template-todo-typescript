import assert from "node:assert";
import { randomBytes, scryptSync } from "node:crypto";
import { monitorEventLoopDelay, performance } from "node:perf_hooks";
import { BOOT_HOOK_TIMEOUT_MS, request } from "./api.ts";

function register(email: string) {
  return request("POST", "/auth/register", undefined, {
    email,
    password: "secret1",
  });
}

/** Milliseconds one password hash takes on this host, with the cost `@Hashed()` uses. */
function hashDuration() {
  const cost = { N: 2 ** 15, r: 8, p: 3, maxmem: 2 ** 28 };
  const start = performance.now();
  scryptSync("secret1", randomBytes(16), 32, cost);
  return performance.now() - start;
}

/** The longest time in milliseconds the event loop stood still during `action`. */
async function longestStall(action: () => Promise<Response>) {
  const delay = monitorEventLoopDelay({ resolution: 1 });
  delay.enable();
  await action();
  delay.disable();
  return delay.max / 1e6;
}

/** The shortest of three refused logins, in milliseconds. */
async function refusalDuration(email: string) {
  const durations: number[] = [];
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const start = performance.now();
    const response = await request("POST", "/auth/login", undefined, {
      email,
      password: "wrong-password",
    });
    durations.push(performance.now() - start);
    assert.strictEqual(response.status, 401);
  }
  return Math.min(...durations);
}

describe("accounts", function () {
  this.timeout(BOOT_HOOK_TIMEOUT_MS);

  it("creates one user when simultaneous registrations share an email", async () => {
    const responses = await Promise.all(
      Array.from({ length: 6 }, () => register("shared@example.com")),
    );
    assert.deepStrictEqual(
      responses.map(({ status }) => status).sort((a, b) => a - b),
      [200, 409, 409, 409, 409, 409],
    );
  });

  it("serves other requests while it hashes a password, not after", async () => {
    const stalls: number[] = [];
    for (const name of ["first", "second", "third"]) {
      stalls.push(await longestStall(() => register(`${name}@example.com`)));
    }
    assert.ok(
      Math.min(...stalls) < hashDuration() / 2,
      `the event loop stood still for ${stalls.join(", ")} ms`,
    );
  });

  it("takes as long to refuse an unknown email as a wrong password, not a fraction of it", async () => {
    assert.strictEqual((await register("known@example.com")).status, 200);
    const known = await refusalDuration("known@example.com");
    const unknown = await refusalDuration("unknown@example.com");
    assert.ok(
      unknown > known / 2,
      `an unknown email took ${unknown} ms, a wrong password ${known} ms`,
    );
  });
});
