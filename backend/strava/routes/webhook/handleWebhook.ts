import { Request, Response } from "express"
import { updateActivity } from "../../../db/operations/activities/updateActivity"
import { getUserFromStravaId } from "../../../db/operations/users/selectUser"
import { updateActivityFromWebhook } from "../updateActivities"
import { checkIsDormantUser } from "../../../db/schema/users"
import { updateUser } from "../../../db/operations/users/updateUser"

export async function handleStravaWebhook(req: Request, res: Response) {
  res.status(200).send("EVENT_RECEIVED")

  const {
    aspect_type, // "create" | "update" | "delete"
    object_type, // "activity" | "athlete"
    object_id, // Activity ID or Athlete ID
    owner_id, // Strava Athlete ID
    updates, // e.g., { title: "New Name" } or { authorized: "false" }
  } = req.body

  try {
    if (object_type == "activity") {
      if (aspect_type == "create") {
        const user = await getUserFromStravaId(owner_id)
        if (user === null) {
          console.error(
            `Create webhook received for strava user id: ${owner_id}, but no user exists in database`,
          )
        } else {
          // Don't update activity for dormant user
          if (!checkIsDormantUser(user)) {
            await updateActivityFromWebhook(user, object_id)
          }
        }
      } else if (aspect_type == "update") {
        if (updates.title) {
          updateActivity(object_id, { name: updates.title })
        }
        if (updates.type) {
          updateActivity(object_id, { sport: updates.type })
        }
      } else if (aspect_type == "delete") {
        updateActivity(object_id, { active: false })
      }
    } else if (object_type == "athlete" && updates?.authorized == "false") {
      updateUser(owner_id, { active: false })
    }
  } catch (err) {
    console.error("Error processing Strava webhook event:", err)
  }
}
