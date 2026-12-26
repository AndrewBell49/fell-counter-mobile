import { ErrorRequestHandler, Router } from "express"
import {
  updateActivitiesFull,
  updateActivitiesQuick,
} from "./routes/updateActivities"
import { getUser } from "./routes/user/index"
import { getBagData } from "./routes/bagData"
import { getActivityData } from "./routes/activityData"
import { getFellData } from "./routes/fellData"
import { getTrigData } from "./routes/trigData"
import { getFellClassificationData } from "./routes/fellClassificationData"
import { getClassificationData } from "./routes/classificationData"
import { getSyncBounds } from "./routes/syncBounds"
import { activeJobs } from "../lib/jobs/activeJobs"
import { handleUpdateBags } from "./routes/bagFells"
import { authMiddleware } from "../lib/authMiddleware"
import { verifyStravaWebhook } from "./routes/webhook/verifyWebhook"
import { handleStravaWebhook } from "./routes/webhook/handleWebhook"
import { checkIsDormantUser } from "../db/schema/users"
import { getFellSearch } from "./routes/fellSearch"
import { handleRecheckActivity } from "./routes/recheckActivity"

const router = Router()

router.get("/webhook", verifyStravaWebhook)
router.post("/webhook", handleStravaWebhook)

router.use(authMiddleware)

router.get("/test", (_, res) => {
  return res.status(200).json({ success: true })
})
// All routes below
router.post("/update-activities", (_, res) => {
  if (activeJobs.get(res.locals.user.clerk_id)?.status === "running") {
    return res
      .status(409)
      .json({ error: "This user is already running an update job" })
  }

  activeJobs.set(res.locals.user.clerk_id, { status: "running" })

  const dormantUser = checkIsDormantUser(res.locals.user)

  res.status(202).json({
    message: "Successfully started updating activities",
    first_update: res.locals.user.first_update,
    dormant: dormantUser,
  })

  // full check if user is inactive coming back
  if (
    res.locals.user.first_update ||
    !res.locals.user.data_back_checked ||
    dormantUser
  ) {
    updateActivitiesFull(res.locals.user, dormantUser)
  } else {
    updateActivitiesQuick(res.locals.user)
  }
})
router.post("/update-bags", handleUpdateBags)
router.get("/update-activities/status", (_, res) => {
  const job = activeJobs.get(res.locals.user.clerk_id)
  res.json({ status: job?.status ?? "idle" })
})
router.get("/user", getUser)
router.get("/sync-bounds", getSyncBounds)
router.get("/bag-data/:page", getBagData)
router.get("/fell-classification-data/:page", getFellClassificationData)
router.get("/trig-data/:page", getTrigData)
router.get("/activity-data/:page", getActivityData)
router.get("/classification-data/:page", getClassificationData)
router.get("/fell-data/:page", getFellData)
router.get("/search-fells", getFellSearch)
router.post("/recheck-activity/:activityId", handleRecheckActivity)

// Error handling middleware
const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  console.error(
    `Internal server error for: ${req.method} ${req.originalUrl}:`,
    err,
  )
  res.status(500).json({ error: "Internal Server Error" })
}
router.use(errorHandler)

export default router
