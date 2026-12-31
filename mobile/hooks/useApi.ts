import { showError } from "@/components/utils/Alert"
import { ApiError, isNetworkError } from "@/services/errors/apiError"
import { getError } from "@/services/errors/errorMessage"
import { useAuth } from "@clerk/expo"

const RETRIES = 5
const MAX_SLEEP = 10_000
const AUTH_ALERT_COOLDOWN_MS = 10_000

let lastAuthAlertAt = 0

function notifySessionExpired(message?: string) {
  const now = Date.now()
  if (now - lastAuthAlertAt < AUTH_ALERT_COOLDOWN_MS) return
  lastAuthAlertAt = now

  showError(
    message ??
      "Your session could not be verified. If this keeps happening, please log out and log back in.",
    "Session Expired",
  )
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export function useApi() {
  const { getToken } = useAuth()

  async function request<T>({
    url,
    options,
    allowedCodes = [],
    retries = RETRIES,
    suppressAuthAlert = false,
  }: {
    url: string
    options?: RequestInit
    allowedCodes?: number[]
    retries?: number
    suppressAuthAlert?: boolean
  }): Promise<T> {
    let lastError: ApiError
    console.log(`Api started for ${url}`)

    for (let i = 1; i <= retries; i++) {
      try {
        const token = await getToken()
        if (!token) {
          const authErr = new ApiError(
            401,
            "You are not signed in. Please log out and log back in if this keeps happening.",
            "auth",
          )
          if (!suppressAuthAlert) notifySessionExpired(authErr.message)
          throw authErr
        }

        const res = await fetch(url, {
          ...options,
          headers: {
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "true",
            Authorization: `Bearer ${token}`,
            ...options?.headers,
          },
        })

        if (res.ok || allowedCodes.includes(res.status)) {
          return (await res.json()) as T
        }

        const err = await ApiError.fromResponse(res)
        if (err.kind === "auth" && !suppressAuthAlert) {
          notifySessionExpired(err.message)
        }
        if (res.status < 500) throw err // bail, no retry (includes 401, 429)
        lastError = err // 5xx, retry
      } catch (err) {
        if (err instanceof ApiError) throw err

        if (isNetworkError(err)) {
          lastError = new ApiError(
            0,
            "No internet connection. Please check your connection and try again.",
            "offline",
          )
        } else {
          lastError = new ApiError(
            0,
            getError(err).message || "Something went wrong. Please try again.",
            "unknown",
          )
        }
      }

      if (i < retries) {
        await sleep(
          Math.min(MAX_SLEEP, 100 * Math.pow(2, i)) + 100 * Math.random(),
        )
      }
    }

    throw lastError!
  }

  return { request }
}

type ApiHook = ReturnType<typeof useApi>
export type RequestFn = ApiHook["request"]
