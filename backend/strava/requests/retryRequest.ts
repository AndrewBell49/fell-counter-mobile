import axios, { AxiosRequestConfig, AxiosResponse, isAxiosError } from "axios"
import { getError } from "../../lib/errors/errorMessage"

const RETRIES = 5
const MAX_SLEEP = 10_000

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function getRetryAfterMs(response: AxiosResponse): number | null {
  const header = response.headers?.["retry-after"]
  if (!header) return null

  const seconds = Number(header)
  if (!Number.isNaN(seconds)) return Math.max(0, seconds * 1000)

  const dateMs = Date.parse(header)
  return Number.isNaN(dateMs) ? null : Math.max(0, dateMs - Date.now())
}

export async function makeRequest<T>(
  url: string,
  options: AxiosRequestConfig = {},
): Promise<{ ok: true; data: T } | { ok: false; response: AxiosResponse }> {
  let lastError: Error

  for (let i = 1; i <= RETRIES; i++) {
    let retryAfterMs: number | null = null

    try {
      const res = await axios({ url, ...options })
      return { ok: true, data: res.data as T }
    } catch (err) {
      if (isAxiosError(err) && err.response) {
        const status = err.response.status
        const isRetryable4xx = status === 429 || status === 408

        if (status < 500 && !isRetryable4xx) {
          return { ok: false, response: err.response } // Non-retryable 4xx, bail immediately
        }

        if (isRetryable4xx && i === RETRIES) {
          return { ok: false, response: err.response }
        }

        retryAfterMs = getRetryAfterMs(err.response)
        lastError = new Error(`Request failed: ${status}`)
      } else {
        lastError = getError(err)
      }
      console.log(lastError.message)
    }

    if (i < RETRIES) {
      const backoffMs =
        Math.min(MAX_SLEEP, 1000 * Math.pow(2, i)) + 1000 * Math.random()
      await sleep(
        retryAfterMs !== null ? Math.max(backoffMs, retryAfterMs) : backoffMs,
      )
    }
  }

  throw lastError!
}
