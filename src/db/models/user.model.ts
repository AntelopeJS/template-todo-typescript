import { BasicDataModel } from "@antelopejs/interface-database-decorators";
import { User } from "../tables/user.table";

export class UserModel extends BasicDataModel(User, "users") {
  async getUserByEmail(email: string) {
    return (await this.getBy("email", email)).at(0);
  }

  /**
   * Create a new user. `@Hashed()` stores only a hash of `password`,
   * computed on the thread pool.
   *
   * @throws DuplicateKeyError when a user already has that email
   */
  async createUser({ email, password }: Pick<User, "email" | "password">) {
    const user = new User();
    user.email = email;
    await user.setHashAsync("password", password);

    await this.insert(user);
  }
}
