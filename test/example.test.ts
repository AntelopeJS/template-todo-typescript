import assert from "node:assert";
import {
  BOOT_HOOK_TIMEOUT_MS,
  readIds,
  readList,
  readProfile,
  readTask,
  request,
  requestText,
  signIn,
  type Session,
  type TaskFields,
} from "./api.ts";

describe("todo API", () => {
  let session: Session;
  let token: string;
  let registeredAfter: number;

  before(async function () {
    this.timeout(BOOT_HOOK_TIMEOUT_MS);
    registeredAfter = Date.now();
    session = await signIn("test");
    ({ token } = session);
  });

  it("returns the authenticated user profile with timestamps", async () => {
    const response = await request("GET", "/auth/me", token);
    assert.strictEqual(response.status, 200);
    const profile = await readProfile(response);
    assert.strictEqual(profile.id, session.userId);
    assert.strictEqual(profile.email, session.email);
    assert.strictEqual(Object.hasOwn(profile, "authenticated"), false);
    assert.ok(
      Date.parse(profile.createdAt) >= registeredAfter,
      `createdAt is ${profile.createdAt}`,
    );
    assert.ok(
      Date.parse(profile.updatedAt) >= registeredAfter,
      `updatedAt is ${profile.updatedAt}`,
    );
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
    ({ token } = await signIn("types"));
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
      const response = await requestText("POST", "/tasks/new", body, token);
      assert.strictEqual(response.status, 400);
    });
  }
});
