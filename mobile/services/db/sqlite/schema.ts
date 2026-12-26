export enum Category {
  "ACTIVE" = "active station",
  "INTERSECTED" = "intersected station",
  "FBM" = "fundamental benchmark",
  "OTHER" = "other",
  "SURVEY_MARK" = "survey mark",
  "PILLAR" = "pillar",
  "UNKNOWN" = "unknown",
}

export enum Condition {
  "G" = "in good condition",
  "S" = "in slightly damaged condition",
  "C" = "converted",
  "D" = "damaged",
  "R" = "with just remains left",
  "T" = "toppled over",
  "M" = "moved",
  "V" = "unreachable but visible",
  "Q" = "possibly missing",
  "N" = "unfindable",
  "X" = "destroyed",
  "P" = "inaccessible",
  "U" = "in unknown condition",
  "Z" = "in unknown condition",
}

export interface Fell {
  id: number
  name: string
  elevation: number
  latitude: number
  longitude: number
  country: string
  trig: boolean
  trig_attached: boolean
}

export interface Trig {
  fell_id: number
  trigpointing_id: number
  waypoint: string | null
  category_code: string
  condition: string
  county: string | null
  town: string | null
  approximate_elevation: boolean
}

export interface Classification {
  id: number
  name: string
  description: string
}

export interface FellClassification {
  fell_id: number
  classification_id: number
}

export interface Activity {
  id: number
  name: string
  description?: string
  distance: number | null
  elapsed_time: number | null
  moving_time: number | null
  elevation: number | null
  sport: string | null
  start_date: number
  average_speed?: number
  max_speed?: number
  summary_polyline?: string
}

export interface Bag {
  id: number
  fell_id: number
  activity_id: number | null
  bag_date: number | null
  manual: boolean
}

export interface PendingSync {
  id: number
  action: "ADD_BAG" | "REMOVE_BAG"
  payload: string
  created_at: number
}
