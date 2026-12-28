import {
  Controller,
  HTTPResult,
  type RequestContext,
} from "@antelopejs/interface-api";
import {
  DataController,
  DefaultRoutes,
  GetDataControllerMeta,
  RegisterDataController,
} from "@antelopejs/interface-data-api";
import {
  type Parameters,
  Query,
  Validation,
} from "@antelopejs/interface-data-api/components";
import { Authentication } from "@antelopejs/interface-auth";
import { Task } from "../db/tables/task.table";
import { TaskModel } from "../db/models/task.model";
import type { AuthUser } from "../routes/auth";
import {
  Access,
  AccessMode,
  Filter,
  Listable,
  Mandatory,
  ModelReference,
  Sortable,
  Validator,
} from "@antelopejs/interface-data-api/metadata";
import { Model } from "@antelopejs/interface-database-decorators";

/** The part of {@link TaskDataAPI} that the task routes use. */
interface TaskRouteHost {
  taskModel: TaskModel;
}

/** Whether a value is a string PostgreSQL can store: it refuses NUL. */
function isText(value: unknown): value is string {
  return typeof value === "string" && !value.includes("\0");
}

/** The answer the default `get` route gives for an id that names no row. */
function notFound() {
  return new HTTPResult(404, "Not Found");
}

/**
 * The ids among `ids` that name tasks belonging to `caller`, read in one query.
 * Leaves out an id PostgreSQL cannot store, a missing row, a row without
 * `userId`, and every row when the token has no `userId`.
 */
async function ownTaskIds(model: TaskModel, ids: string[], caller: AuthUser) {
  const tasks = await model.getBy("_id", ...ids.filter(isText));
  return tasks
    .filter(({ userId }) => userId != null && userId === caller.userId)
    .map(({ _id }) => _id);
}

/**
 * Reads a `new` or `edit` body as the default routes do: checks the
 * `@Mandatory` and `@Validator` fields, then keeps only the fields `@Access`
 * lets the client write. An `edit` returns only the fields the body holds, so
 * the others keep their stored value: `WriteProperties` writes every writable
 * field unless it gets a stored row, so `edit` passes it an empty one.
 */
async function writableFields(
  host: TaskRouteHost,
  action: "new" | "edit",
  params: Parameters.NewParameters,
  body: Buffer,
) {
  const meta = GetDataControllerMeta(host);
  const data = Validation.ParseBody(body);
  if (!params.noMandatory) {
    Validation.MandatoryFields(meta, data, action);
  }
  await Validation.ValidateTypes(meta, data);
  const stored = action === "edit" ? {} : undefined;
  return Query.WriteProperties(host, meta, data, action, stored);
}

/**
 * The task routes, each with `Authentication()` appended to its parameters and
 * scoped to the authenticated user.
 *
 * Appending, rather than prepending, keeps the positional arguments the default
 * `DataController` handlers read, while a request without a token gets a 401
 * and one with an invalid or expired token a 403. `get`, `edit` and `delete`
 * treat another user's task as a missing one; `list` always filters on the
 * caller's `userId`; `new` sets `userId` from the token; `new` and `edit` write
 * through {@link TaskModel}, which sets the dates. `get` looks the task up by
 * its primary key and checks its owner on the row it reads.
 */
const OwnedTaskRoutes = {
  get: {
    ...DefaultRoutes.Get,
    args: [...DefaultRoutes.Get.args, Authentication()],
    func(
      this: TaskRouteHost,
      ctx: RequestContext,
      params: Parameters.GetParameters,
      caller: AuthUser,
    ) {
      if (!isText(params.id)) {
        throw notFound();
      }
      const ownTask = DefaultRoutes.WithGetGuard((_ctx, task) => {
        if (task.userId == null || task.userId !== caller.userId) {
          throw notFound();
        }
      });
      return ownTask.func.call(this, ctx, { ...params, index: undefined });
    },
  },
  list: {
    ...DefaultRoutes.List,
    args: [...DefaultRoutes.List.args, Authentication()],
    func(
      this: TaskRouteHost,
      ctx: RequestContext,
      params: Parameters.ListParameters,
      caller: AuthUser,
    ) {
      return DefaultRoutes.List.func.call(this, ctx, {
        ...params,
        filters: { ...params.filters, userId: [caller.userId, "eq"] },
      });
    },
  },
  new: {
    ...DefaultRoutes.New,
    args: [...DefaultRoutes.New.args, Authentication()],
    async func(
      this: TaskRouteHost,
      _ctx: RequestContext,
      params: Parameters.NewParameters,
      body: Buffer,
      caller: AuthUser,
    ) {
      const fields = await writableFields(this, "new", params, body);
      return this.taskModel.createTask({ ...fields, userId: caller.userId });
    },
  },
  edit: {
    ...DefaultRoutes.Edit,
    args: [...DefaultRoutes.Edit.args, Authentication()],
    async func(
      this: TaskRouteHost,
      _ctx: RequestContext,
      params: Parameters.EditParameters,
      body: Buffer,
      caller: AuthUser,
    ) {
      const fields = await writableFields(this, "edit", params, body);
      const [ownId] = await ownTaskIds(this.taskModel, [params.id], caller);
      if (ownId === undefined) {
        return notFound();
      }
      await this.taskModel.updateTask(params.id, fields);
      return undefined;
    },
  },
  delete: {
    ...DefaultRoutes.Delete,
    args: [...DefaultRoutes.Delete.args, Authentication()],
    async func(
      this: TaskRouteHost,
      ctx: RequestContext,
      params: Parameters.DeleteParameters,
      caller: AuthUser,
    ) {
      const id = await ownTaskIds(this.taskModel, params.id, caller);
      if (id.length === 0) {
        return 0;
      }
      return DefaultRoutes.Delete.func.call(this, ctx, { id });
    },
  },
};

/**
 * Task CRUD routes under `/tasks`: `get`, `list`, `new`, `edit` and `delete`,
 * each requiring a valid token and reaching only the caller's own tasks.
 */
@RegisterDataController()
export class TaskDataAPI extends DataController(
  Task,
  OwnedTaskRoutes,
  Controller("/tasks"),
) {
  @ModelReference()
  @Model(TaskModel, "default")
  declare taskModel: TaskModel;

  @Listable()
  @Sortable()
  @Access(AccessMode.ReadOnly)
  declare _id: string;

  @Listable()
  @Sortable()
  @Mandatory("new", "edit")
  @Validator((value) => value !== "" && isText(value))
  @Access(AccessMode.ReadWrite)
  declare title: string;

  @Listable()
  @Validator((value) => value === null || isText(value))
  @Access(AccessMode.ReadWrite)
  declare description?: string | null;

  @Listable()
  @Sortable()
  @Filter()
  @Access(AccessMode.ReadOnly)
  declare userId: string;

  @Listable()
  @Sortable()
  @Access(AccessMode.ReadOnly)
  declare createdAt: Date;

  @Listable()
  @Sortable()
  @Access(AccessMode.ReadOnly)
  declare updatedAt: Date;
}
