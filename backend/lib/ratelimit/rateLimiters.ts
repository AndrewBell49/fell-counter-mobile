import { rateLimit, ipKeyGenerator } from "express-rate-limit"
import type { Request, Response } from "express"

// Key by Clerk user ID (since these run after authMiddleware)
const keyByUser = (req: Request, res: Response) => {
  return res.locals.user?.clerk_id ?? ipKeyGenerator(req.ip ?? "unknown")
}

// 1. General reads (paginated data, user info, search)
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60,
  keyGenerator: keyByUser,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many requests, please slow down." },
})

// 2. Heavy Strava / GPX routes (update-activities, recheck-activity)
export const heavyJobLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  keyGenerator: keyByUser,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many sync requests. Please wait a few minutes." },
})

// 3. Update activity limiting, for Strava API requests
export const updateActivityJobLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  keyGenerator: keyByUser,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many sync requests. Please wait a few minutes." },
})

// 4. Data loading limiter
export const dataLoadingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500,
  keyGenerator: keyByUser,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "Too many data loading requests. Please wait a few minutes.",
  },
})

// 5. Optional safety net for Strava webhook (high IP limit)
export const webhookLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: "draft-8",
  legacyHeaders: false,
})
