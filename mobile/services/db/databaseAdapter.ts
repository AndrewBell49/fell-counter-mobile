import { RequestFn } from "@/hooks/useApi"
import * as SQLite from "expo-sqlite"
import { ActivityFromSearch, FellFromSearch } from "../strava/search"
import { BagUpdateResult } from "../strava/updateBags"
import { NewPendingSync } from "./sqlite/pendingSync/insertPendingSync"
import type {
  Activity,
  Bag,
  Classification,
  Fell,
  FellClassification,
  PendingSync,
} from "./sqlite/schema"
import { SyncDelta } from "./sqlite/sync/types"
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

export interface DatabaseAdapter {
  db: SQLite.SQLiteDatabase

  // General requests
  getFellsByIds(fellIds: number[]): Promise<Fell[]>
  getFellById(fellId: number): Promise<Fell | null>
  getActivityById(activityId: number): Promise<Activity | null>

  // Updating database
  insertFells(fells: Fell[] | Fell): Promise<void>
  removeFells(ids: number[] | number): Promise<void>
  insertClassifications(
    classifications: Classification[] | Classification,
  ): Promise<void>
  removeClassifications(classificationIds: number[] | number): Promise<void>
  insertFellClassifications(
    fellClassifications: FellClassification[] | FellClassification,
  ): Promise<void>
  removeFellClassifications(
    fellClassifications: FellClassification[] | FellClassification,
  ): Promise<void>
  insertActivities(activities: Activity[] | Activity): Promise<void>
  removeActivities(activityIds: number[] | number): Promise<void>
  insertBags(bags: Bag[] | Bag): Promise<void>
  removeBags(bagIds: number[] | number): Promise<void>
  removeOrphanedFells(): Promise<void>
  applyDelta(delta: SyncDelta): Promise<void>

  // Queries
  getMaxMinBagDate(): Promise<IGetMaxMinBagDate>

  // Bag Visuals
  getBagCount(): Promise<IGetBagCount>
  getBagHeightBoxPlot(): Promise<IGetBagHeightBoxPlot>
  getBagsInDateOrder(): Promise<IGetBagsInDateOrder[]>
  getBagsByCountry(): Promise<IGetCountryBag[]>
  getPopularFells(count: number): Promise<IGetPopularFells[]>
  getHighFells(count: number): Promise<IGetHighFells[]>
  getRecentActivity(): Promise<IActivityListItem | null>
  getBaggingActivities(count: number): Promise<IGetBaggingActivities[]>

  // Sport Visuals
  getSportCounts(): Promise<IGetSportCount[]>
  getActivityDistanceInDateOrder(
    sport: string,
  ): Promise<IGetActivityDistanceInDateOrder[]>

  // Map
  getBagLocationsByClassification(
    classificationId: number,
  ): Promise<IGetFellLocations[]>
  getAllClassifications(): Promise<Classification[]>

  // Pending Sync
  insertPendingSync(
    pendingSync: NewPendingSync[] | NewPendingSync,
  ): Promise<void>
  removePendingSyncByIds(ids: number[]): Promise<void>
  removePendingSyncByActionAndBagId(
    action: "ADD_BAG" | "REMOVE_BAG",
    bagId: number,
  ): Promise<void>
  selectPendingSync(): Promise<PendingSync[]>
  selectBagById(bagId: number): Promise<Bag | null>

  // Fell & Activity Info
  getActivities(params?: IGetActivitiesParams): Promise<IActivityListItem[]>
  getFellInfo(fellId: number): Promise<IGetFellInfo | undefined>
  getActivityInfo(activityId: number): Promise<IGetActivityInfo | undefined>
  updateBagId(currentId: number, newId: number): Promise<void>
  removeBag(
    bagId: number,
    request: RequestFn,
  ): Promise<Omit<BagUpdateResult, "bagMap">>
  addBag(
    bag: Omit<Bag, "id">,
    request: RequestFn,
  ): Promise<Omit<BagUpdateResult, "bagMap">>

  // Searching
  searchActivities(search: string): Promise<ActivityFromSearch[]>
  searchFells(search: string): Promise<FellFromSearch[]>

  // Exclude sports
  getAllSportsAndExclude(): Promise<IGetAllSportsAndExclude[]>
  insertExcludeSport(sport: string): Promise<void>
  deleteExcludeSport(sport: string): Promise<void>
  selectExcludeSports(): Promise<string[]>

  // Settings
  setSettings(key: string, value: string): Promise<void>
  getSetting(key: string): Promise<string | null>
}
