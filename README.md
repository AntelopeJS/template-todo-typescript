<a href="https://github.com/AntelopeJS/antelopejs"><img data-illustration src="./.github/readme/strip.svg" width="100%" alt="TEMPLATE · TODO TYPESCRIPT: part of AntelopeJS, hexagonal architecture beyond your own code. A glowing button reads Star AntelopeJS."></a>

<div align="center">

# AntelopeJS todo app TypeScript template

<a href="./LICENSE"><img data-illustration alt="License" src="https://img.shields.io/badge/License-Apache_2.0-000000?style=for-the-badge&labelColor=000000&color=000000"></a> <a href="https://discord.gg/g4pFt6eXqu"><img data-illustration alt="Discord" src="https://img.shields.io/badge/Discord-18181B?logo=discord&style=for-the-badge&color=000000"></a> <a href="https://framework.antelopejs.com/docs/guides/full-stack-tutorial"><img data-illustration alt="Documentation" src="https://img.shields.io/badge/Docs-18181B?style=for-the-badge&color=000000"></a> <a href="https://github.com/AntelopeJS/antelopejs"><img data-illustration alt="Star AntelopeJS" src="https://img.shields.io/github/stars/AntelopeJS/antelopejs?label=Star%20AntelopeJS&style=for-the-badge&labelColor=000000&color=000000&logo=github"></a>

**Todo API template for AntelopeJS in TypeScript, with database models, JWT authentication and generated CRUD routes.**

[Documentation](https://framework.antelopejs.com/docs/guides/full-stack-tutorial) · [All interfaces and providers](https://github.com/AntelopeJS/antelopejs#ecosystem)

</div>

## Create it

Create a project from this template and add the modules that implement its interfaces (`@antelopejs/api`, `@antelopejs/auth-jwt` and `@antelopejs/postgres`):

```bash
npx @antelopejs/core project init my-todo --template todo-app-typescript
cd my-todo
npx @antelopejs/core project modules install --yes
```

The template ships an `antelope.config.ts` that already lists `@antelopejs/postgres` and `@antelopejs/auth-jwt`, so `npx @antelopejs/core project modules install --yes` adds only the API module next to them, with a default configuration. The project serves the API on `http://localhost:8080`, connects to PostgreSQL at `postgres://postgres:postgres@localhost:5432/antelopejs`, and signs its tokens with the secret `dev`.

The `dev` secret works in development only: `ajs project start` refuses to start with it. Before you deploy, set the `JWT_SECRET` environment variable to a random value, such as the output of `openssl rand -base64 48`, and `POSTGRES_URL` to your database (see `.env.example`). Also set `publicBaseUrl`, the public URL of your API, in the config of the API module, which requires it in production.

Several modules implement `@antelopejs/interface-database`, and `modules install` would pick one by the order of the interface's list, so the template names its database itself. To use another one, replace the `postgres` entry in `antelope.config.ts`.

## Run it

Start PostgreSQL with the template's `compose.yaml`, which publishes it on `127.0.0.1` only, then run the project:

```bash
docker compose up -d --wait
```

```bash
npx @antelopejs/core project dev --watch
```

Register, log in, and send the token in the `x-antelopejs-auth` header:

```bash
curl -X POST localhost:8080/auth/register -d '{"email":"me@example.com","password":"secret"}'
TOKEN=$(curl -s -X POST localhost:8080/auth/login -d '{"email":"me@example.com","password":"secret"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')
curl -X POST localhost:8080/tasks/new -H "x-antelopejs-auth: $TOKEN" -H "Content-Type: application/json" -d '{"title":"Try AntelopeJS"}'
curl localhost:8080/tasks/list -H "x-antelopejs-auth: $TOKEN"
```

| Method   | Route                   | What it does                   |
| -------- | ----------------------- | ------------------------------ |
| `POST`   | `/auth/register`        | Creates a user                 |
| `POST`   | `/auth/login`           | Returns a JWT                  |
| `GET`    | `/auth/me`              | Returns the authenticated user |
| `GET`    | `/tasks/list`           | Lists your tasks (paginated)   |
| `GET`    | `/tasks/get?id=<id>`    | Returns one of your tasks      |
| `POST`   | `/tasks/new`            | Creates a task that you own    |
| `PUT`    | `/tasks/edit?id=<id>`   | Updates one of your tasks      |
| `DELETE` | `/tasks/delete?id=<id>` | Deletes your tasks among `id`s |

The `/tasks` routes and `/auth/me` answer `401` without a token and `403` with an invalid or expired one. Each `/tasks` route reaches only the caller's tasks. `new` takes `userId` from the token and sets `createdAt` and `updatedAt`, `edit` refreshes `updatedAt`, `get` and `edit` answer `404` for a task of another user as for a missing one, and `delete` skips such ids.

## Test it

```bash
pnpm test
```

`ajs module test` builds the module and starts it with the API, auth-jwt and PostgreSQL modules. `antelope.test.ts` starts a throwaway PostgreSQL container with Testcontainers, so the tests need a running Docker daemon, and serves the API on a free port. Set `PG_TEST_URL` to a disposable PostgreSQL server to skip the container.

Arguments go to `ajs module test`, so `pnpm test -f test/example.test.ts` runs one file.

If you rename the module in `package.json`, rename it in `antelope.config.ts` and `antelope.test.ts` too.

## Next steps

- [Full-stack tutorial](https://framework.antelopejs.com/docs/guides/full-stack-tutorial): a similar task API built step by step, with other routes and fields than this one.
- [Database](https://framework.antelopejs.com/docs/guides/database), [Authentication](https://framework.antelopejs.com/docs/guides/authentication) and [Data API](https://framework.antelopejs.com/docs/guides/data-api): the guides behind each part.
- [Testing](https://framework.antelopejs.com/docs/module-development/testing): write module tests.

Using Claude Code or Codex? Install the [AntelopeJS agent skills plugin](https://github.com/AntelopeJS/agent-skills) so your agent knows the framework and its CLI.

## Contributing

See [CONTRIBUTING.md](https://github.com/AntelopeJS/.github/blob/main/CONTRIBUTING.md). Run `pnpm install` then `pnpm run checks` before you open a pull request.

## Part of AntelopeJS

This template belongs to [AntelopeJS](https://github.com/AntelopeJS/antelopejs), the TypeScript framework where modules depend on contracts and the application chooses the provider. The open-source back office [AntelopeJS DMS](https://github.com/AntelopeJS/dms) is built on it.

## License

[Apache-2.0](./LICENSE)
