export type ApiErrorKind =
  | "offline"
  | "server"
  | "rate_limit"
  | "auth"
  | "client"
  | "unknown"

export class ApiError extends Error {
  status: number
  kind: ApiErrorKind

  constructor(status: number, message: string, kind?: ApiErrorKind) {
    super(message)
    this.status = status
    this.kind = kind ?? ApiError.kindFromStatus(status)
    this.name = "ApiError"
  }

  static kindFromStatus(status: number): ApiErrorKind {
    if (status === 0) return "offline"
    if (status === 401) return "auth"
    if (status === 429) return "rate_limit"
    if (status >= 500) return "server"
    if (status >= 400) return "client" // includes 403
    return "unknown"
  }

  static async fromResponse(res: Response): Promise<ApiError> {
    const body = await res.json().catch(() => ({}))
    const serverMessage =
      typeof body?.error === "string" ? body.error : undefined
    const kind = ApiError.kindFromStatus(res.status)

    const fallbackMessages: Record<ApiErrorKind, string> = {
      offline:
        "No internet connection. Please check your connection and try again.",
      server:
        "The server is temporarily unavailable. Please try again shortly.",
      rate_limit: "Too many requests. Please wait a few minutes and try again.",
      auth: "Your session has expired. If this keeps happening, please log out and back in.",
      client:
        res.status === 403
          ? "You don't have permission to do that."
          : "That request couldn't be completed. Please try again.",
      unknown: "Something went wrong. Please try again.",
    }

    return new ApiError(
      res.status,
      serverMessage ?? fallbackMessages[kind],
      kind,
    )
  }
}

/** Helper to distinguish genuine network errors from other thrown values */
export function isNetworkError(err: unknown): boolean {
  if (!(err instanceof Error)) return false
  const msg = err.message.toLowerCase()
  return (
    err.name === "TypeError" ||
    msg.includes("network request failed") ||
    msg.includes("failed to fetch") ||
    msg.includes("network error")
  )
}
