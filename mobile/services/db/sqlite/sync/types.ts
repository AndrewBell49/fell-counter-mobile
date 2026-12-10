import {
  Activity,
  Bag,
  Classification,
  Fell,
  FellClassification,
  Trig,
} from "../schema"

export interface SyncDelta {
  removedBagIds: number[]
  removedFellClassifications: FellClassification[]
  removedActivityIds: number[]
  removedClassificationIds: number[]
  removedFellIds: number[]
  removedTrigFellIds: number[]
  fells: Fell[]
  trigs: Trig[]
  classifications: Classification[]
  activities: Activity[]
  fellClassifications: FellClassification[]
  bags: Bag[]
}
