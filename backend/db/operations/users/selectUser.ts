import { db } from "../.."
import { eq } from "drizzle-orm"
import { User, users } from "../../schema/users"

export async function getUserFromClerkId(
  clerkId: string,
): Promise<User | null> {
  const result = await db
    .select()
    .from(users)
    .where(eq(users.clerk_id, clerkId))
    .limit(1)

  return result[0] ?? null
}

export async function getUserFromStravaId(
  stravaId: number,
): Promise<User | null> {
  const result = await db
    .select()
    .from(users)
    .where(eq(users.id, stravaId))
    .limit(1)

  return result[0] ?? null
}
