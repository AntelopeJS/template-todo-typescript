import assert from "node:assert";
import {
  BOOT_HOOK_TIMEOUT_MS,
  readIds,
  readList,
  readLogin,
  readTask,
  request,
  type Credentials,
  type TaskFields,
} from "./api.ts";

describe("todo API", () => {
  const credentials: Credentials = {
    email: "test@example.com",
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
