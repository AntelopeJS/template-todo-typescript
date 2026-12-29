import { BasicDataModel } from "@antelopejs/interface-database-decorators";
import { Task } from "../tables/task.table";

export class TaskModel extends BasicDataModel(Task, "tasks") {}
