import { RequestFn } from "@/hooks/useApi"
import {
  BagUpdateItem,
  BagUpdateResult,
  sendBagUpdates,
} from "@/services/strava/updateBags"
import { insertBag, updateBagId } from "../bag/insertBag"
import { removeBags } from "../bag/removeBag"
import { DB_TYPE } from "../constants"
import { insertPendingSync } from "../pendingSync/insertPendingSync"
import { removePendingSyncByActionAndBagId } from "../pendingSync/removePendingSyncByActionAndBagId"
import { Bag } from "../schema"

export async function addBag(
  db: DB_TYPE,
  bag: Omit<Bag, "id">,
  request: RequestFn,
): Promise<Omit<BagUpdateResult, "bagMap">> {
  const tempBagId = await insertBag(db, bag)
  const bagUpdate: BagUpdateItem = {
    fell_id: bag.fell_id,
    temp_id: tempBagId,
    activity_id: bag.activity_id,
    bag_sequence: -1,
    bag_date: bag.bag_date,
  }

  const { status, bagMap, error } = await sendBagUpdates(
    [bagUpdate],
    [],
    request,
  )

  if (status === "SUCCESS") {
    for (const [tempIdReturned, newIdReturned] of bagMap.entries()) {
      await updateBagId(db, tempIdReturned, newIdReturned)
    }
  } else if (status === "RETRY") {
    await insertPendingSync(db, {
      action: "ADD_BAG",
      payload: JSON.stringify(bagUpdate),
      created_at: Date.now(),
    })
  } else if (status === "ERROR") {
    await removePendingSyncByActionAndBagId(db, "ADD_BAG", tempBagId)
    await removeBags(db, [tempBagId])
  }

  return { status, error }
}
