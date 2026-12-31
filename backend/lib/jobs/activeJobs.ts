export type JobFailureReason = "strava_rate_limit" | "strava_auth" | "unknown"

export interface ActiveJob {
  status: "running" | "completed" | "failed"
  reason?: JobFailureReason
  message?: string
}

export const activeJobs = new Map<string, ActiveJob>()

export const activeDescriptionJobs = new Set<string>()
