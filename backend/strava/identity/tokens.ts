import { User } from "../../db/schema/users"
import { clerkClient } from "../../lib/authMiddleware"

export async function getAccessTokenFromUser(user: User) {
  const tokens = await clerkClient.users.getUserOauthAccessToken(
    user.clerk_id,
    "custom_strava" as never,
  )
  const accessToken = tokens.data[0]?.token
  if (!accessToken) throw new Error("No active Strava access token")
  return accessToken
}
