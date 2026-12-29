export const activeJobs = new Map<
  string,
  { status: "running" | "completed" | "failed" }
>()

export const activeDescriptionJobs = new Set<string>()
