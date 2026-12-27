import { getTableColumns, sql, or } from "drizzle-orm"
import { db } from "../.."
import { activities, NewActivity, Activity } from "../../schema/activities"

export async function insertActivity(
  activity: NewActivity,
): Promise<Activity[]> {
  const {
    id,
    updated_at,
    description,
    extra_data_got,
    recheck_details,
    checked_date,
    active,
    ...summaryColumns
  } = getTableColumns(activities)

  const conflictSet = Object.fromEntries(
    Object.keys(summaryColumns).map((key) => [key, sql.raw(`EXCLUDED.${key}`)]),
  )

  const hasChanges = or(
    ...Object.keys(summaryColumns).map(
      (key) =>
        sql`${activities[key as keyof typeof summaryColumns]} IS DISTINCT FROM EXCLUDED.${sql.raw(key)}`,
    ),
  )

  return await db
    .insert(activities)
    .values(activity)
    .onConflictDoUpdate({
      target: activities.id,
      set: {
        ...conflictSet,
        updated_at: new Date(),
      },
      where: hasChanges,
    })
    .returning()
}
