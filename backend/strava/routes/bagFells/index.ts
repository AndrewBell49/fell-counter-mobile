import { Request, Response } from "express"
import { getBagListFromBody, getPositiveIntListFromBody } from "../params"
import { insertBag } from "../../../db/operations/bags/insertBag"
import { User } from "../../../db/schema/users"
import { deactivateBags } from "../../../db/operations/bags/updateBag"
import { getError } from "../../../lib/errors/errorMessage"

export async function handleUpdateBags(req: Request, res: Response) {
  const user: User = res.locals.user

  const addBags = getBagListFromBody(req, res, "addBags")
  if (addBags === null) return

  const removeBagIds = getPositiveIntListFromBody(req, res, "removeBagIds")
  if (removeBagIds === null) return

  try {
    const bagMap = new Map<number, number>()

    if (addBags.length > 0) {
      const newBags = await insertBag(
        addBags.map((bag) => ({
          fell_id: bag.fell_id,
          user_id: user.id,
          activity_id: bag.activity_id,
          bag_sequence: bag.bag_sequence,
          bag_date: bag.bag_date !== null ? new Date(bag.bag_date) : null,
          manual: true,
        })),
      )

      const usedNewBagIds = new Set<number>()

      addBags.forEach((tempBag) => {
        const newBag = newBags.find(
          (b) =>
            !usedNewBagIds.has(b.id) &&
            b.activity_id === tempBag.activity_id &&
            (b.bag_date?.getTime() ?? null) === tempBag.bag_date &&
            b.fell_id === tempBag.fell_id &&
            b.bag_sequence === tempBag.bag_sequence,
        )
        if (newBag) {
          usedNewBagIds.add(newBag.id)
          bagMap.set(tempBag.temp_id, newBag.id)
        } else {
          console.error(
            `Could not match new bag for temp_id ${tempBag.temp_id} (user ${user.clerk_id})`,
          )
        }
      })
    }

    if (removeBagIds.length > 0) {
      await deactivateBags(user.id, removeBagIds)
    }

    res.status(200).json({
      success: true,
      bag_map: Array.from(bagMap.entries()),
    })
  } catch (err) {
    console.error(
      `Failed to update bags for ${user.clerk_id}:`,
      getError(err).message,
    )
    res.status(500).json({
      error:
        "Couldn't save your bag updates right now. Please try again later.",
    })
  }
}
