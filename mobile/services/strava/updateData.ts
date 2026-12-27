import { RequestFn } from "@/hooks/useApi"
import { SERVER_URL } from "./constants"

interface UpdateSchema<T, R> {
  items: T[]
  removed_items: R[]
  finished: boolean
  nextCursor: number | string | null
}

export async function getUpdateData<T, R>(
  name: string,
  lastUpdated: Date | null,
  currentDate: Date,
  request: RequestFn,
): Promise<{ items: T[]; removedItems: R[] }> {
  const items: T[] = []
  const removedItems: R[] = []

  let cursorId: string | number = 0

  while (true) {
    const data: UpdateSchema<T, R> = await request<UpdateSchema<T, R>>({
      url: `${SERVER_URL}/strava/${name}-data/${encodeURIComponent(String(cursorId))}?currentDate=${currentDate.getTime()}&lastUpdated=${lastUpdated?.getTime() ?? ""}`,
    })

    items.push(...data.items)
    removedItems.push(...data.removed_items)

    if (
      data.finished ||
      data.nextCursor === null ||
      data.nextCursor === cursorId
    ) {
      break
    }
    cursorId = data.nextCursor
  }

  return { items, removedItems }
}
