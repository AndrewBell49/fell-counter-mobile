import { Request, Response } from "express"
import { ENV } from "../../../lib/env"

export function verifyStravaWebhook(req: Request, res: Response) {
  const mode = req.query["hub.mode"]
  const token = req.query["hub.verify_token"]
  const challenge = req.query["hub.challenge"]

  if (mode === "subscribe" && token === ENV.stravaVerifyToken) {
    return res.status(200).json({ "hub.challenge": challenge })
  }

  return res.sendStatus(403)
}
