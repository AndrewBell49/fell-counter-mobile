import { RequestFn } from "@/hooks/useApi"
import { SQLiteDatabase } from "expo-sqlite"
import { ActivityFromSearch, FellFromSearch } from "../strava/search"
import { BagUpdateResult } from "../strava/updateBags"
import { DatabaseAdapter } from "./databaseAdapter"
import { insertActivities } from "./sqlite/activity/insertActivity"
import { removeActivities } from "./sqlite/activity/removeActivity"
import {
  getActivityById,
  searchActivities,
} from "./sqlite/activity/selectActivity"
import { insertBags, updateBagId } from "./sqlite/bag/insertBag"
import { removeBags } from "./sqlite/bag/removeBag"
import { getMaxMinBagDate } from "./sqlite/bag/selectBag"
import { selectBagById } from "./sqlite/bag/selectBagById"
import { insertClassifications } from "./sqlite/classification/insertClassification"
import { removeClassifications } from "./sqlite/classification/removeClassification"
import { deleteExcludeSport } from "./sqlite/excludeSports/deleteExcludeSport"
import { insertExcludeSport } from "./sqlite/excludeSports/insertExcludeSport"
import {
  getAllSportsAndExclude,
  selectExcludeSports,
} from "./sqlite/excludeSports/selectExcludeSport"
import { insertFellClassifications } from "./sqlite/fellClassification/insertFellClassification"
import { removeFellClassifications } from "./sqlite/fellClassification/removeFellClassification"
import { insertFells } from "./sqlite/fells/insertFell"
import { removeFells } from "./sqlite/fells/removeFell"
import { removeOrphanedFells } from "./sqlite/fells/removeOrphanedFells"
import {
  getFellById,
  getFellsByIds,
  searchFells,
} from "./sqlite/fells/selectFell"
import {
  insertPendingSync,
  type NewPendingSync,
} from "./sqlite/pendingSync/insertPendingSync"
import { removePendingSyncByIds } from "./sqlite/pendingSync/removePendingSync"
import { removePendingSyncByActionAndBagId } from "./sqlite/pendingSync/removePendingSyncByActionAndBagId"
import { selectPendingSync } from "./sqlite/pendingSync/selectPendingSync"
import type {
  Activity,
  Bag,
  Classification,
  Fell,
  FellClassification,
  PendingSync,
} from "./sqlite/schema"
import { insertSettings } from "./sqlite/settings/insertSettings"
import { selectSettings } from "./sqlite/settings/selectSettings"
import { addBag } from "./sqlite/sync/addBag"
import { removeBag } from "./sqlite/sync/removeBag"
import { applyDelta } from "./sqlite/sync/syncDelta"
import type { SyncDelta } from "./sqlite/sync/types"
import { getActivities } from "./sqlite/visuals/getActivities"
import { getSportCounts } from "./sqlite/visuals/getActivityCounts"
import { getActivityDistanceInDateOrder } from "./sqlite/visuals/getActivityDistanceInDateOrder"
import { getActivityInfo } from "./sqlite/visuals/getActivityInfo"
import { getAllClassifications } from "./sqlite/visuals/getAllClassifications"
import { getBagCount } from "./sqlite/visuals/getBagCount"
import { getBaggingActivities } from "./sqlite/visuals/getBaggingActivities"
import { getBagHeightBoxPlot } from "./sqlite/visuals/getBagHeightBoxPlot"
import { getBagLocationsByClassification } from "./sqlite/visuals/getBagLocationsByClassification"
import { getBagsByCountry } from "./sqlite/visuals/getBagsByCountry"
import { getBagsInDateOrder } from "./sqlite/visuals/getBagsInDateOrder"
import { getFellInfo } from "./sqlite/visuals/getFellInfo"
import { getHighFells } from "./sqlite/visuals/getHighFells"
import { getPopularFells } from "./sqlite/visuals/getPopularFells"
import { getRecentActivity } from "./sqlite/visuals/getRecentActivity"
import type {
  IActivityListItem,
  IGetActivitiesParams,
  IGetActivityDistanceInDateOrder,
  IGetActivityInfo,
  IGetAllSportsAndExclude,
  IGetBagCount,
  IGetBaggingActivities,
  IGetBagHeightBoxPlot,
  IGetBagsInDateOrder,
  IGetCountryBag,
  IGetFellInfo,
  IGetFellLocations,
  IGetHighFells,
  IGetMaxMinBagDate,
  IGetPopularFells,
  IGetSportCount,
} from "./types"

export class SQLiteAdapter implements DatabaseAdapter {
  constructor(public db: SQLiteDatabase) {}

  // General requests
  getFellsByIds(fellIds: number[]): Promise<Fell[]> {
    return getFellsByIds(this.db, fellIds)
  }
  getFellById(fellId: number): Promise<Fell | null> {
    return getFellById(this.db, fellId)
  }
  getActivityById(activityId: number): Promise<Activity | null> {
    return getActivityById(this.db, activityId)
  }

  // Updating database
  insertFells(fells: Fell[] | Fell): Promise<void> {
    return insertFells(this.db, fells)
  }
  removeFells(ids: number[] | number): Promise<void> {
    return removeFells(this.db, ids)
  }
  insertClassifications(
    classifications: Classification[] | Classification,
  ): Promise<void> {
    return insertClassifications(this.db, classifications)
  }
  removeClassifications(classificationIds: number[] | number): Promise<void> {
    return removeClassifications(this.db, classificationIds)
  }
  insertFellClassifications(
    fellClassifications: FellClassification[] | FellClassification,
  ): Promise<void> {
    return insertFellClassifications(this.db, fellClassifications)
  }
  removeFellClassifications(
    fellClassifications: FellClassification[] | FellClassification,
  ): Promise<void> {
    return removeFellClassifications(this.db, fellClassifications)
  }
  insertActivities(activities: Activity[] | Activity): Promise<void> {
    return insertActivities(this.db, activities)
  }
  removeActivities(activityIds: number[] | number): Promise<void> {
    return removeActivities(this.db, activityIds)
  }
  insertBags(bags: Bag[] | Bag): Promise<void> {
    return insertBags(this.db, bags)
  }
  removeBags(bagIds: number[] | number): Promise<void> {
    return removeBags(this.db, bagIds)
  }
  removeOrphanedFells(): Promise<void> {
    return removeOrphanedFells(this.db)
  }
  applyDelta(delta: SyncDelta): Promise<void> {
    return applyDelta(this.db, delta)
  }
  getMaxMinBagDate(): Promise<IGetMaxMinBagDate> {
    return getMaxMinBagDate(this.db)
  }

  // Bag Visuals
  getBagCount(): Promise<IGetBagCount> {
    return getBagCount(this.db)
  }
  getBagHeightBoxPlot(): Promise<IGetBagHeightBoxPlot> {
    return getBagHeightBoxPlot(this.db)
  }
  getBagsInDateOrder(): Promise<IGetBagsInDateOrder[]> {
    return getBagsInDateOrder(this.db)
  }
  getBagsByCountry(): Promise<IGetCountryBag[]> {
    return getBagsByCountry(this.db)
  }
  getPopularFells(count: number): Promise<IGetPopularFells[]> {
    return getPopularFells(this.db, count)
  }
  getHighFells(count: number): Promise<IGetHighFells[]> {
    return getHighFells(this.db, count)
  }
  getBaggingActivities(count: number): Promise<IGetBaggingActivities[]> {
    return getBaggingActivities(this.db, count)
  }

  // Sport Visuals
  getSportCounts(): Promise<IGetSportCount[]> {
    return getSportCounts(this.db)
  }
  getActivityDistanceInDateOrder(
    sport: string,
  ): Promise<IGetActivityDistanceInDateOrder[]> {
    return getActivityDistanceInDateOrder(sport, this.db)
  }

  // Maps
  getBagLocationsByClassification(
    classificationId: number,
  ): Promise<IGetFellLocations[]> {
    return getBagLocationsByClassification(classificationId, this.db)
  }
  getAllClassifications(): Promise<Classification[]> {
    return getAllClassifications(this.db)
  }

  // Pending Sync
  insertPendingSync(
    pendingSync: NewPendingSync[] | NewPendingSync,
  ): Promise<void> {
    return insertPendingSync(this.db, pendingSync)
  }
  removePendingSyncByIds(ids: number[]): Promise<void> {
    return removePendingSyncByIds(this.db, ids)
  }
  selectPendingSync(): Promise<PendingSync[]> {
    return selectPendingSync(this.db)
  }
  removePendingSyncByActionAndBagId(
    action: "ADD_BAG" | "REMOVE_BAG",
    bagId: number,
  ): Promise<void> {
    return removePendingSyncByActionAndBagId(this.db, action, bagId)
  }
  selectBagById(bagId: number): Promise<Bag | null> {
    return selectBagById(this.db, bagId)
  }

  // Fell & Activity Info
  getActivities(params?: IGetActivitiesParams): Promise<IActivityListItem[]> {
    return getActivities(this.db, params)
  }
  getFellInfo(fellId: number): Promise<IGetFellInfo | undefined> {
    return getFellInfo(fellId, this.db)
  }
  getActivityInfo(activityId: number): Promise<IGetActivityInfo | undefined> {
    return getActivityInfo(activityId, this.db)
  }
  getRecentActivity(): Promise<IActivityListItem | null> {
    return getRecentActivity(this.db)
  }

  updateBagId(currentId: number, newId: number): Promise<void> {
    return updateBagId(this.db, currentId, newId)
  }
  removeBag(
    bagId: number,
    request: RequestFn,
  ): Promise<Omit<BagUpdateResult, "bagMap">> {
    return removeBag(this.db, bagId, request)
  }
  addBag(
    bag: Omit<Bag, "id">,
    request: RequestFn,
  ): Promise<Omit<BagUpdateResult, "bagMap">> {
    return addBag(this.db, bag, request)
  }

  // Searching
  searchActivities(search: string): Promise<ActivityFromSearch[]> {
    return searchActivities(this.db, search)
  }
  searchFells(search: string): Promise<FellFromSearch[]> {
    return searchFells(this.db, search)
  }

  // Exclude sports
  getAllSportsAndExclude(): Promise<IGetAllSportsAndExclude[]> {
    return getAllSportsAndExclude(this.db)
  }
  insertExcludeSport(sport: string): Promise<void> {
    return insertExcludeSport(this.db, sport)
  }
  deleteExcludeSport(sport: string): Promise<void> {
    return deleteExcludeSport(this.db, sport)
  }
  selectExcludeSports(): Promise<string[]> {
    return selectExcludeSports(this.db)
  }

  // Settings
  getSetting(key: string): Promise<string | null> {
    return selectSettings(this.db, key)
  }
  setSettings(key: string, value: string): Promise<void> {
    return insertSettings(this.db, key, value)
  }
}
