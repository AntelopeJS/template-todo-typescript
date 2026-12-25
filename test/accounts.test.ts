import assert from "node:assert";
import { BOOT_HOOK_TIMEOUT_MS, request } from "./api.ts";

function register(email: string) {
  return request("POST", "/auth/register", undefined, {
    email,
    password: "secret1",
  });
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
});
