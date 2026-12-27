import { User } from "../../db/schema/users"
import { clerkClient } from "../../lib/authMiddleware"

const EXPIRY_BUFFER_MS = 5 * 60 * 1000 // Refresh 5 minutes before actual expiry

type CachedToken = {
  token: string
  expiresAtMs: number
}

const tokenCache = new Map<string, CachedToken>()

export async function getAccessTokenFromUser(user: User) {
  const cachedToken = tokenCache.get(user.clerk_id)
  if (cachedToken && cachedToken.expiresAtMs + EXPIRY_BUFFER_MS > Date.now()) {
    return cachedToken.token
  }

  const tokens = await clerkClient.users.getUserOauthAccessToken(
    user.clerk_id,
    "custom_strava" as never,
  )
  const accessToken = tokens.data[0]?.token
  if (!accessToken) throw new Error("No active Strava access token")
  const expiresAt = tokens.data[0]?.expiresAt ?? Date.now()
  tokenCache.set(user.clerk_id, { token: accessToken, expiresAtMs: expiresAt })
  return accessToken
}
