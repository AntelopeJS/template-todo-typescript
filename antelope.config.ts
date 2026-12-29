import { defineConfig } from "@antelopejs/interface-core/config";

export default defineConfig({
  name: "antelopejs-module",
  modules: {
    "antelopejs-module": {
      source: {
        type: "local",
        path: ".",
        watchDir: ["src"],
        installCommand: ["npx tsc"],
        reloadCommand: ["npx tsc"],
      },
    },
    postgres: {
      source: {
        type: "package",
        package: "@antelopejs/postgres",
        version: "~0.5.0",
      },
      config: { url: "postgres://postgres:postgres@localhost:5432/antelopejs" },
    },
    "auth-jwt": {
      source: {
        type: "package",
        package: "@antelopejs/auth-jwt",
        version: "~1.4.0",
      },
      config: { secret: "dev" },
    },
  },
  envOverrides: {
    POSTGRES_URL: "modules.postgres.config.url",
    JWT_SECRET: "modules.auth-jwt.config.secret",
  },
});
