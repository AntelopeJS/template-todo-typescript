import { defineConfig } from "@antelopejs/interface-core/config";
import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer,
} from "@testcontainers/postgresql";
import { findFreePort } from "./test/free-port";

let container: StartedPostgreSqlContainer | undefined;

export default defineConfig({
  name: "antelopejs-module-test",
  modules: {
    "antelopejs-module": {
      source: {
        type: "local",
        path: ".",
        installCommand: ["node node_modules/typescript/bin/tsc"],
      },
    },
    api: {
      source: {
        type: "package",
        package: "@antelopejs/api",
        version: "~1.7.10",
      },
    },
    "auth-jwt": {
      source: {
        type: "package",
        package: "@antelopejs/auth-jwt",
        version: "~1.2.0",
      },
      config: {
        secret:
          "test-only-jwt-secret-0123456789-abcdefghijklmnopqrstuvwxyz-ABCDEFGH",
      },
    },
    postgres: {
      source: {
        type: "package",
        package: "@antelopejs/postgres",
        version: "~0.4.6",
      },
    },
  },
  test: {
    folder: "test",
    /**
     * Serves the API on a free port, starts a throwaway PostgreSQL server (or uses the
     * one `PG_TEST_URL` names) and
     * points the modules to them.
     */
    async setup() {
      const port = await findFreePort();
      const apiUrl = `http://127.0.0.1:${port}`;
      process.env.TEST_API_URL = apiUrl;
      container = process.env.PG_TEST_URL
        ? undefined
        : await new PostgreSqlContainer("postgres:18-alpine")
            .withDatabase("antelopejs_test")
            .start();
      const url = process.env.PG_TEST_URL ?? container?.getConnectionUri();
      return {
        modules: {
          api: {
            config: {
              publicBaseUrl: apiUrl,
              servers: [{ protocol: "http", host: "127.0.0.1", port }],
            },
          },
          postgres: { config: { url } },
        },
      };
    },
    async cleanup() {
      await container?.stop();
    },
  },
});
