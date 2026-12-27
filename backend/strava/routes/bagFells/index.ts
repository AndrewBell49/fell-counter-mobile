import { Request, Response } from "express"
import { getBagListFromBody, getPositiveIntListFromBody } from "../params"
import { insertBag } from "../../../db/operations/bags/insertBag"
import { User } from "../../../db/schema/users"
import { deactivateBags } from "../../../db/operations/bags/updateBag"

export async function handleUpdateBags(req: Request, res: Response) {
  const user: User = res.locals.user

  const addBags = getBagListFromBody(req, res, "addBags")
  if (addBags === null) return

  const removeBagIds = getPositiveIntListFromBody(req, res, "removeBagIds")
  if (removeBagIds === null) return

  const newBags = await insertBag(
    addBags.map((bag) => {
      return {
        fell_id: bag.fell_id,
        user_id: user.id,
        activity_id: bag.activity_id,
        bag_sequence: bag.bag_sequence,
        bag_date: new Date(bag.bag_date),
        manual: true,
      }
    }),
  )

  const bagMap: Map<number, number> = new Map()
  addBags.forEach((tempBag) => {
    const newBag = newBags.find(
      (b) =>
        !bagMap.values().toArray().includes(b.id) &&
        b.activity_id === tempBag.activity_id &&
        b.bag_date?.getTime() === tempBag.bag_date &&
        b.fell_id === tempBag.fell_id &&
        b.bag_sequence === tempBag.bag_sequence,
    )
    if (newBag) {
      bagMap.set(tempBag.temp_id, newBag.id)
    } else {
      console.error("Could not find a match between new bags and temp bags")
    }
  })

  await deactivateBags(user.id, removeBagIds)

  res.status(200).json({ success: true, bag_map: Array.from(bagMap.entries()) })
}
