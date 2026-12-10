import { ErrorRequestHandler, Router } from "express"
import { updateActivities } from "./routes/updateActivities"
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

const router = Router()

router.use(authMiddleware)

// All routes below
router.post("/update-activities", (req, res) => {
  if (activeJobs.has(res.locals.user.clerk_id)) {
    return res
      .status(409)
      .json({ error: "This user is already running an update job" })
  }

  activeJobs.set(res.locals.user.clerk_id, { status: "running" })

  res.status(202).json({ message: "Successfully started updating activities" })

  updateActivities(res.locals.user)
})
router.post("/update-bags", handleUpdateBags)
router.get("/update-activities/status", (req, res) => {
  const job = activeJobs.get(res.locals.user.clerk_id)
  res.json({ status: job?.status ?? "idle" })
})
router.get("/user", getUser)
router.get("/sync-bounds", getSyncBounds)
router.get("/bag-data/:page", getBagData)
router.get("/activity-data/:page", getActivityData)
router.get("/fell-data/:page", getFellData)
router.get("/trig-data/:page", getTrigData)
router.get("/fell-classification-data/:page", getFellClassificationData)
router.get("/classification-data/:page", getClassificationData)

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
