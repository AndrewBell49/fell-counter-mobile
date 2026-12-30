import dotenv from "dotenv"

dotenv.config()

function requireEnvVar(key: string) {
  const value = process.env[key]
  if (!value) {
    throw Error(`${key} is a required environment variable, but not found`)
  }
  return value
}

export const ENV = Object.freeze({
  databaseUrl: requireEnvVar("DATABASE_URL"),
  seedDbFileName: requireEnvVar("SEED_DB_FILE_NAME"),
  clerkSecretKey: requireEnvVar("CLERK_SECRET_KEY"),
  stravaVerifyToken: requireEnvVar("STRAVA_VERIFY_TOKEN"),
  distanceToCount: Number(requireEnvVar("DISTANCE_TO_COUNT")),
  distanceToExit: Number(requireEnvVar("DISTANCE_TO_EXIT")),
})
