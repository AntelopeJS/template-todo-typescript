import {
  Table,
  Field,
  Index,
  Relation,
  RegisterTable,
  CreationTime,
  UpdateTime,
} from "@antelopejs/interface-database-decorators";
import { User } from "./user.table";

@RegisterTable("tasks", "default")
export class Task extends Table {
  @Field("string")
  declare _id: string;

  @Field("string")
  declare title: string;

  @Field("string")
  declare description?: string | null;

  @Relation({ to: () => User })
  @Index()
  @Field("string")
  declare userId: string;

  @CreationTime()
  @Field("date")
  declare createdAt: Date;

  @UpdateTime()
  @Field("date")
  declare updatedAt: Date;
}
