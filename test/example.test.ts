import assert from "node:assert";
import {
  BOOT_HOOK_TIMEOUT_MS,
  readIds,
  readList,
  readLogin,
  readTask,
  request,
  testEmail,
  type Credentials,
  type TaskFields,
} from "./api.ts";

describe("todo API", () => {
  const credentials: Credentials = {
    email: testEmail("test"),
    password: "password",
  };
  let token: string;

  before(async function () {
    this.timeout(BOOT_HOOK_TIMEOUT_MS);
    const register = await request(
      "POST",
      "/auth/register",
      undefined,
      credentials,
    );
    assert.ok(register.ok, `POST /auth/register returned ${register.status}`);
    const login = await request("POST", "/auth/login", undefined, credentials);
    assert.strictEqual(login.status, 200);
    ({ token } = await readLogin(login));
  });

  it("rejects a task body that is not a JSON object", async () => {
    const response = await request("POST", "/tasks/new", token, null);
    assert.strictEqual(response.status, 400);
  });

  it("creates and lists tasks", async () => {
    const created = await request("POST", "/tasks/new", token, {
      title: "Write tests",
      description: "Cover the todo API",
    });
    assert.ok(created.ok, `POST /tasks/new returned ${created.status}`);

    const list = await request("GET", "/tasks/list", token);
    assert.strictEqual(list.status, 200);
    const { results } = await readList(list);
    assert.deepStrictEqual(
      results.map((task) => task.title),
      ["Write tests"],
    );
  });

  it("keeps the fields an edit leaves out", async () => {
    const created = await request("POST", "/tasks/new", token, {
      title: "Keep me",
      description: "and me",
    });
    const [id] = await readIds(created);
    const edit = async (body: TaskFields) => {
      const response = await request(
        "PUT",
        `/tasks/edit?id=${id}`,
        token,
        body,
      );
      assert.strictEqual(response.status, 200);
      const task = await readTask(
        await request("GET", `/tasks/get?id=${id}`, token),
      );
      return [task.title, task.description];
    };

    assert.deepStrictEqual(await edit({ description: "new" }), [
      "Keep me",
      "new",
    ]);
    assert.deepStrictEqual(await edit({ title: "Renamed" }), [
      "Renamed",
      "new",
    ]);
  });
});

describe("task field types", () => {
  let token: string;

  before(async function () {
    this.timeout(BOOT_HOOK_TIMEOUT_MS);
    const credentials = { email: testEmail("types"), password: "password" };
    await request("POST", "/auth/register", undefined, credentials);
    const login = await request("POST", "/auth/login", undefined, credentials);
    ({ token } = await readLogin(login));
  });

  const REFUSED: Array<[string, string]> = [
    ["a null title", '{"title":null}'],
    ["an empty title", '{"title":""}'],
    ["a numeric title", '{"title":5}'],
    ["an object title", '{"title":{"a":1}}'],
    ["a title holding NUL", '{"title":"a\\u0000b"}'],
    ["an array description", '{"title":"t","description":[1]}'],
    ["a description holding NUL", '{"title":"t","description":"\\u0000"}'],
  ];

  for (const [name, body] of REFUSED) {
    it(`answers 400 to a new task with ${name}`, async () => {
      const response = await fetch(`${process.env.TEST_API_URL}/tasks/new`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-antelopejs-auth": token,
        },
        body,
      });
      assert.strictEqual(response.status, 400);
    });
  }
});
