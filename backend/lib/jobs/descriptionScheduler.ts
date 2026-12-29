import { getUsersNeedingDescriptionUpdate } from "../../db/operations/users/selectUser"
import { runDescriptionUpdateInBackground } from "../../strava/routes/updateActivities"

const INTERVAL_MS = 20 * 60 * 1000
const MAX_USERS_PER_RUN = 3
const MAX_ACTIVITIES_PER_USER = 50

let isRunning = false

export function startDescriptionScheduler() {
  setInterval(async () => {
    if (isRunning) return
    isRunning = true

    try {
      const pendingUsers =
        await getUsersNeedingDescriptionUpdate(MAX_USERS_PER_RUN)

      for (const user of pendingUsers) {
        await runDescriptionUpdateInBackground(user, MAX_ACTIVITIES_PER_USER)
      }
    } catch (err) {
      console.error("Description scheduler error:", err)
    } finally {
      isRunning = false
    }
  }, INTERVAL_MS)
}
