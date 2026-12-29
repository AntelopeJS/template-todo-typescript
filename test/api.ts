import assert from "node:assert";
import { randomUUID } from "node:crypto";

/** Address of the API that the `antelope.test.ts` setup serves for this suite. */
const API_URL = process.env.TEST_API_URL;

const RUN_ID = randomUUID();

/** An email no earlier run registered, so runs can share the database `PG_TEST_URL` names. */
export function testEmail(name: string) {
  return `${name}-${RUN_ID}@example.com`;
}

/** The email and password of a registration or login body. */
export interface Credentials {
  email: string;
  password: string;
}

/** The task fields a `new` or `edit` body can carry. */
export interface TaskFields {
  title?: string;
  description?: string;
  userId?: string;
}

/** A task as the `get` and `list` routes answer it. */
export interface TaskView {
  title: string;
  description?: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

/** A successful `POST /auth/login` answer. */
interface LoginView {
  token: string;
  user: { id: string };
}

/** A registered user and the token its login gave. */
export interface Session {
  token: string;
  userId: string;
  email: string;
}

/** A `GET /auth/me` answer. */
export interface ProfileView {
  id: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

/** A `GET /tasks/list` answer. */
export interface ListView {
  results: TaskView[];
  total: number;
}

function isObject(value: unknown): value is object {
  return typeof value === "object" && value !== null;
}

function isTaskView(value: unknown): value is TaskView {
  return (
    isObject(value) &&
    "title" in value &&
    typeof value.title === "string" &&
    (!("description" in value) || typeof value.description === "string") &&
    "userId" in value &&
    typeof value.userId === "string" &&
    "createdAt" in value &&
    typeof value.createdAt === "string" &&
    "updatedAt" in value &&
    typeof value.updatedAt === "string"
  );
}

function isLoginView(value: unknown): value is LoginView {
  return (
    isObject(value) &&
    "token" in value &&
    typeof value.token === "string" &&
    "user" in value &&
    isObject(value.user) &&
    "id" in value.user &&
    typeof value.user.id === "string"
  );
}

function isProfileView(value: unknown): value is ProfileView {
  return (
    isObject(value) &&
    "id" in value &&
    typeof value.id === "string" &&
    "email" in value &&
    typeof value.email === "string" &&
    "createdAt" in value &&
    typeof value.createdAt === "string" &&
    "updatedAt" in value &&
    typeof value.updatedAt === "string"
  );
}

function isListView(value: unknown): value is ListView {
  return (
    isObject(value) &&
    "results" in value &&
    Array.isArray(value.results) &&
    value.results.every(isTaskView) &&
    "total" in value &&
    typeof value.total === "number"
  );
}

function isText(value: unknown): value is string {
  return typeof value === "string";
}

function isTextList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isText);
}

/** Sends a JSON request to the API, with the token in the auth header when there is one. */
export function request(
  method: string,
  path: string,
  token?: string,
  body?: Credentials | TaskFields | null,
): Promise<Response> {
  return requestText(
    method,
    path,
    body !== undefined ? JSON.stringify(body) : undefined,
    token,
  );
}

/** Sends `text` as the body of a request, whatever it holds. */
export function requestText(
  method: string,
  path: string,
  text?: string,
  token?: string,
): Promise<Response> {
  return fetch(`${API_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token && { "x-antelopejs-auth": token }),
    },
    ...(text !== undefined && { body: text }),
  });
}

async function readAs<Answer>(
  response: Response,
  isAnswer: (value: unknown) => value is Answer,
): Promise<Answer> {
  const body: unknown = await response.json();
  assert.ok(isAnswer(body), `${response.url} answered ${JSON.stringify(body)}`);
  return body;
}

/** The answer of a login that succeeded. */
function readLogin(response: Response): Promise<LoginView> {
  return readAs(response, isLoginView);
}

/** Registers and logs in a fresh test user named `name`. */
export async function signIn(name: string): Promise<Session> {
  const credentials: Credentials = {
    email: testEmail(name),
    password: "password",
  };
  const register = await request(
    "POST",
    "/auth/register",
    undefined,
    credentials,
  );
  assert.ok(register.ok, `POST /auth/register returned ${register.status}`);
  const login = await request("POST", "/auth/login", undefined, credentials);
  assert.strictEqual(login.status, 200);
  const { token, user } = await readLogin(login);
  return { token, userId: user.id, email: credentials.email };
}

/** The answer of `GET /auth/me`. */
export function readProfile(response: Response): Promise<ProfileView> {
  return readAs(response, isProfileView);
}

/** The answer of `GET /tasks/get`. */
export function readTask(response: Response): Promise<TaskView> {
  return readAs(response, isTaskView);
}

/** The answer of `GET /tasks/list`. */
export function readList(response: Response): Promise<ListView> {
  return readAs(response, isListView);
}

/** The ids `POST /tasks/new` answers. */
export function readIds(response: Response): Promise<string[]> {
  return readAs(response, isTextList);
}

/**
 * Timeout in milliseconds for a `before` hook that registers or logs in users:
 * the first of them sends the project's first request, and each register and
 * login pair is slow on a loaded host.
 */
export const BOOT_HOOK_TIMEOUT_MS = 30_000;
