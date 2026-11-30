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
        version: "~0.4.6",
      },
      config: { url: "postgres://postgres:postgres@localhost:5432/antelopejs" },
    },
  },
  envOverrides: {
    POSTGRES_URL: "modules.postgres.config.url",
  },
});
