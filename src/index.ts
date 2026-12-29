import { RegisterSchema } from "@antelopejs/interface-database-decorators";
import "./routes/auth";
import "./data-api/tasks";

export async function start(): Promise<void> {
  await RegisterSchema("default");
}
