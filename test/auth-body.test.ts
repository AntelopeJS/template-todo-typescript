import assert from "node:assert";
import {
  BOOT_HOOK_TIMEOUT_MS,
  request,
  requestText,
  testEmail,
  type Credentials,
} from "./api.ts";

const NOT_CREDENTIALS: Array<[string, string]> = [
  ["null", "null"],
  ["a string", '"secret1"'],
  ["text that is not JSON", "not json"],
  ["a numeric email", '{"email":5,"password":"secret1"}'],
  ["a numeric password", '{"email":"numeric@example.com","password":123456}'],
];

describe("auth bodies", () => {
  const credentials: Credentials = {
    email: testEmail("body"),
    password: "secret1",
  };

  before(async function () {
    this.timeout(BOOT_HOOK_TIMEOUT_MS);
    const register = await request(
      "POST",
      "/auth/register",
      undefined,
      credentials,
    );
    assert.strictEqual(register.status, 200);
  });

  for (const [name, body] of NOT_CREDENTIALS) {
    it(`answers 400 to a register body that is ${name}`, async () => {
      const response = await requestText("POST", "/auth/register", body);
      assert.strictEqual(response.status, 400);
    });

    it(`answers 400 to a login body that is ${name}`, async () => {
      const response = await requestText("POST", "/auth/login", body);
      assert.strictEqual(response.status, 400);
    });
  }

  it("keeps answering 400 for a missing, empty or short field", async () => {
    for (const path of ["/auth/register", "/auth/login"]) {
      for (const body of [
        { email: "body@example.com" },
        { email: "", password: "secret1" },
      ]) {
        const response = await requestText("POST", path, JSON.stringify(body));
        assert.strictEqual(response.status, 400);
        assert.strictEqual(
          await response.text(),
          "Email and password are required",
        );
      }
    }
    const short = await request("POST", "/auth/register", undefined, {
      email: "short@example.com",
      password: "12345",
    });
    assert.strictEqual(short.status, 400);
  });

  it("answers 400 with Email is not valid for a NUL email even with a short password", async () => {
    const response = await request("POST", "/auth/register", undefined, {
      email: "a\0b@example.com",
      password: "123",
    });
    assert.strictEqual(response.status, 400);
    assert.strictEqual(await response.text(), "Email is not valid");
  });

  it("answers 401 on login for an email longer than 254 characters", async () => {
    const response = await request("POST", "/auth/login", undefined, {
      email: `${"a".repeat(290)}@example.com`,
      password: "secret1",
    });
    assert.strictEqual(response.status, 401);
  });

  it("keeps answering 409 for a taken email", async () => {
    const taken = await request(
      "POST",
      "/auth/register",
      undefined,
      credentials,
    );
    assert.strictEqual(taken.status, 409);
  });
});

describe("emails the database cannot store", () => {
  const password = "secret1";

  for (const [name, path, email] of [
    ["register with a NUL", "/auth/register", "a\0b@example.com"],
    ["login with a NUL", "/auth/login", "a\0b@example.com"],
    [
      "register longer than 254 characters",
      "/auth/register",
      `${"a".repeat(243)}@example.com`,
    ],
  ]) {
    it(`answers 400 to a ${name}`, async () => {
      const response = await request("POST", path, undefined, {
        email,
        password,
      });
      assert.strictEqual(response.status, 400);
    });
  }
});
