import {
  Table,
  Field,
  Index,
  HashModifier,
  Hashed,
  RegisterTable,
  CreationTime,
  UpdateTime,
} from "@antelopejs/interface-database-decorators";

@RegisterTable("users", "default")
export class User extends Table.with(HashModifier) {
  @Field("string")
  declare _id: string;

  @Index({ unique: true })
  @Field("string")
  declare email: string;

  @Hashed()
  @Field("string")
  declare password: string;

  @CreationTime()
  @Field("date")
  declare createdAt: Date;

  @UpdateTime()
  @Field("date")
  declare updatedAt: Date;
}
