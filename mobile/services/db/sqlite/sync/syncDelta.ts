import { DB_TYPE } from "../constants"
import { requireDb } from "../setup"
import { insertActivities } from "../activity/insertActivity"
import { removeActivities } from "../activity/removeActivity"
import { removeBags } from "../bag/removeBag"
import { insertBags } from "../bag/insertBag"
import { insertClassifications } from "../classification/insertClassification"
import { removeClassifications } from "../classification/removeClassification"
import { insertFellClassifications } from "../fellClassification/insertFellClassification"
import { removeFellClassifications } from "../fellClassification/removeFellClassification"
import { insertFells } from "../fells/insertFell"
import { removeFells } from "../fells/removeFell"
import { removeOrphanedFells } from "../fells/removeOrphanedFells"
import { insertTrigs } from "../trigs/insertTrig"
import { removeTrigs } from "../trigs/removeTrig"
import { SyncDelta } from "./types"

export async function applyDelta(db: DB_TYPE, delta: SyncDelta): Promise<void> {
  requireDb(db)

  await db.withTransactionAsync(async () => {
    await removeBags(db, delta.removedBagIds)
    await removeFellClassifications(db, delta.removedFellClassifications)
    await removeTrigs(db, delta.removedTrigFellIds)
    // A fell can be removed independently of a trig delta, so clear its
    // dependent trig row before enforcing the fell foreign key.
    await removeTrigs(db, delta.removedFellIds)
    await removeActivities(db, delta.removedActivityIds)
    await removeClassifications(db, delta.removedClassificationIds)
    await removeFells(db, delta.removedFellIds)

    await insertFells(db, delta.fells)
    await insertTrigs(db, delta.trigs)
    await insertClassifications(db, delta.classifications)
    await insertActivities(db, delta.activities)
    await insertFellClassifications(db, delta.fellClassifications)
    await insertBags(db, delta.bags)

    await removeOrphanedFells(db)
  })
}
