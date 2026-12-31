import { RequestFn } from "@/hooks/useApi"
import { BagUpdateResult, sendBagUpdates } from "@/services/strava/updateBags"
import { removeBags } from "../bag/removeBag"
import { selectBagById } from "../bag/selectBagById"
import { DB_TYPE } from "../constants"
import { insertPendingSync } from "../pendingSync/insertPendingSync"
import { removePendingSyncByActionAndBagId } from "../pendingSync/removePendingSyncByActionAndBagId"

export async function removeBag(
  db: DB_TYPE,
  bagId: number,
  request: RequestFn,
): Promise<Omit<BagUpdateResult, "bagMap">> {
  const bag = await selectBagById(db, bagId)
  if (!bag) return { status: "ERROR" }

  await removeBags(db, [bagId])

  const { status, error } = await sendBagUpdates([], [bagId], request)

  if (status === "RETRY") {
    await insertPendingSync(db, {
      action: "REMOVE_BAG",
      payload: JSON.stringify({
        bagId,
        fell_id: bag.fell_id,
        activity_id: bag.activity_id,
        bag_date: bag.bag_date,
      }),
      created_at: Date.now(),
    })
  } else if (status === "ERROR") {
    await removePendingSyncByActionAndBagId(db, "REMOVE_BAG", bagId)
  }

  return { status, error }
}
