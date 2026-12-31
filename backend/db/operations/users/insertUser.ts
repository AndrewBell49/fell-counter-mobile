import { db } from "../.."
import { NewUser, User, users } from "../../schema/users"

export async function insertUser(newUser: NewUser): Promise<User[]> {
  return await db
    .insert(users)
    .values(newUser)
    .onConflictDoUpdate({
      target: users.id,
      set: {
        clerk_id: newUser.clerk_id,
        first_name: newUser.first_name,
        last_name: newUser.last_name,
        profile_picture: newUser.profile_picture,
        active: true,
        updated_at: new Date(),
      },
    })
    .returning()
}
