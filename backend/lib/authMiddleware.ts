import { createClerkClient, verifyToken } from "@clerk/backend"
import { NextFunction, Request, Response } from "express"
import { insertUser } from "../db/operations/users/insertUser"
import { getUserFromClerkId } from "../db/operations/users/selectUser"
import { NewUser, User } from "../db/schema/users"
import { ENV } from "./env"

const clerkClient = createClerkClient({ secretKey: ENV.clerkSecretKey })

export async function getOrCreateUser(clerkUserId: string): Promise<User> {
  const existingUser = await getUserFromClerkId(clerkUserId)
  if (existingUser) {
    if (!existingUser.active) throw new Error("User is inactive")
    return existingUser
  }

  const clerkUser = await clerkClient.users.getUser(clerkUserId)
  const stravaAccount = clerkUser.externalAccounts.find((account) =>
    account.provider.toLowerCase().includes("strava"),
  )
  if (!stravaAccount) throw new Error("No linked Strava account")

  const stravaAthleteId = Number.parseInt(stravaAccount.providerUserId, 10)
  if (!Number.isSafeInteger(stravaAthleteId) || stravaAthleteId <= 0) {
    throw new Error("Invalid Strava athlete ID")
  }

  const newUser: NewUser = {
    id: stravaAthleteId,
    clerk_id: clerkUserId,
    first_name: clerkUser.firstName ?? stravaAccount.firstName ?? "",
    last_name: clerkUser.lastName ?? stravaAccount.lastName ?? "",
    profile_picture: clerkUser.imageUrl ?? "",
  }
  const [user] = await insertUser(newUser)
  return user
}

export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const authorization = req.header("authorization")
  const match = authorization?.match(/^Bearer\s+(.+)$/i)
  if (!match) return res.status(401).json({ error: "Missing bearer token" })

  try {
    const payload = await verifyToken(match[1], {
      secretKey: ENV.clerkSecretKey,
    })
    const clerkUserId = payload.sub
    if (!clerkUserId) {
      return res.status(401).json({ error: "Invalid Clerk token subject" })
    }
    res.locals.user = await getOrCreateUser(clerkUserId)
    res.locals.clerkUserId = clerkUserId
    next()
  } catch (error) {
    console.error("Authentication failed:", error)
    return res.status(401).json({ error: "Unauthorised user" })
  }
}

export { clerkClient }
