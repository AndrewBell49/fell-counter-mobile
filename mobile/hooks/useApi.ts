import { ApiError } from "@/services/errors/apiError"
import { getError } from "@/services/errors/errorMessage"
import { useAuth } from "@clerk/expo"

const RETRIES = 5
const MAX_SLEEP = 10_000

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export function useApi() {
  const { getToken } = useAuth()

  async function request<T>({
    url,
    options,
    allowedCodes = [],
    retries = RETRIES,
  }: {
    url: string
    options?: RequestInit
    allowedCodes?: number[]
    retries?: number
  }): Promise<T> {
    let lastError: ApiError
    console.log(`Api started for ${url}`)
    for (let i = 1; i <= retries; i++) {
      try {
        const token = await getToken()
        if (!token) throw new ApiError(401, "You are not signed in")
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
        if (res.status < 500) throw err // bail, no retry
        lastError = err // 5xx, retry
      } catch (err) {
        if (err instanceof ApiError) throw err
        lastError = new ApiError(0, getError(err).message) // network/unknown error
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
