import { PgTable } from "drizzle-orm/pg-core"
import { drizzle } from "drizzle-orm/libsql"
import { reset } from "drizzle-seed"
import { getTableName } from "drizzle-orm"

import { db } from ".."
import { fells } from "../schema/fells"
import { bags } from "../schema/bags"
import { trigs } from "../schema/trigs"
import { fellClassifications } from "../schema/fellClassifications"
import { classifications } from "../schema/classifications"
import { ENV } from "../../lib/env"
import {
  integer,
  real,
  SQLiteTable,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core"

const seedDb = drizzle(ENV.seedDbFileName)

const fellsSqlite = sqliteTable("fells", {
  id: integer().notNull().primaryKey(),
  name: text(),
  elevation: real(),
  latitude: real().notNull(),
  longitude: real().notNull(),
  country: text(),
  trig: integer().notNull(),
  trig_attached: integer().notNull(),
})

const classificationsSqlite = sqliteTable("classifications", {
  id: integer().notNull().primaryKey(),
  name: text().notNull(),
  description: text().notNull(),
})

const fellClassificationsSqlite = sqliteTable("fell_classifications", {
  fell_id: integer().notNull(),
  classification_id: integer().notNull(),
})

const trigsSqlite = sqliteTable("trigs", {
  fell_id: integer().notNull(),
  trigpointing_id: integer().notNull(),
  waypoint: text(),
  category_code: text(),
  condition: text(),
  county: text(),
  town: text(),
  approximate_elevation: integer().notNull(),
})

const BATCH_SIZE = 500

async function seedTable(sqliteTable: SQLiteTable, pgTable: PgTable) {
  const tableName = getTableName(pgTable)
  const numRows = await seedDb.$count(sqliteTable)

  for (let i = 0; i < numRows; i += BATCH_SIZE) {
    const seedData = await seedDb
      .select()
      .from(sqliteTable)
      .offset(i)
      .limit(BATCH_SIZE)
    await db.insert(pgTable).values(seedData)
    console.log(
      `Successfully seeded ${Math.min(i + BATCH_SIZE, numRows)} / ${numRows} ${tableName}`,
    )
  }

  console.log(`Fully seeded ${tableName}`)
}

async function seed() {
  console.log("Resetting database")
  await reset(db, { bags, fells, trigs, classifications, fellClassifications })
  console.log("Database reset")

  await seedTable(fellsSqlite, fells).catch((err) => {
    console.error("Fell seed failed:", err)
    process.exit(1)
  })
  await seedTable(trigsSqlite, trigs).catch((err) => {
    console.error("Trig seed failed:", err)
    process.exit(1)
  })
  await seedTable(classificationsSqlite, classifications).catch((err) => {
    console.error("Classifications failed:", err)
    process.exit(1)
  })
  await seedTable(fellClassificationsSqlite, fellClassifications).catch(
    (err) => {
      console.error("Fell classifications failed:", err)
      process.exit(1)
    },
  )
  process.exit(0)
}

seed()
  .then(() => {
    console.log("Seed complete")
    process.exit(0)
  })
  .catch((err) => {
    console.error("Seed failed:", err)
    process.exit(1)
  })
