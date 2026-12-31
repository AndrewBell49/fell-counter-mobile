# Fell Counter

Fell Counter is an offline-first React Native application backed by an Express/Postgres API. A signed-in Strava athlete can synchronise activities; the server identifies fells reached during those activities and exposes an incremental data feed. The mobile application mirrors that feed into SQLite and renders all app views from the local database, so the main experience continues to work without a connection.

This README is an architectural guide for coding agents. The web build exists mainly as a placeholder/demo surface and is not the current product focus.

## Repository map

```
fell-counter/
├── mobile/                         Expo + React Native client
│   ├── app/                        Expo Router routes and screen layouts
│   │   ├── (auth)/                 Strava sign-in and deep-link callback
│   │   └── (app)/                  Authenticated tabs and detail screens
│   ├── hooks/                      API, database, and refresh orchestration
│   ├── context/                    Session, offline-mode, update, and database providers
│   ├── services/
│   │   ├── db/                     DatabaseAdapter contract and implementations
│   │   │   └── sqlite/             Schema, mutations, and local read models
│   │   ├── errors/                 ApiError, ApiErrorKind, and network helpers
│   │   ├── strava/                 Server sync, bag updates, and pending-write replay
│   │   └── storage/                SecureStore/localStorage wrapper
│   └── components/                 Screens' reusable UI, banners, alerts, maps, and visualisations
└── backend/                        Express API + Drizzle/Postgres data layer
    ├── auth/                       Strava OAuth and encrypted token handling
    ├── strava/                     Authenticated sync and incremental-feed routes
    │   └── routes/updateActivities/ Strava activity/stream analysis
    ├── db/
    │   ├── schema/                 Drizzle tables and active/inactive views
    │   ├── operations/             Query and mutation functions
    │   └── seed/                   Fell/reference-data seed and maintenance scripts
    └── lib/                        Environment, rate limiters, geometry, job, and error helpers
```

## System model

The authoritative server database is Postgres. It stores shared reference data (`fells`, `trigs`, `classifications`, `fell_classifications`) and user-owned data (`users`, `activities`, `bags`). A `bag` means one occurrence of a user visiting a fell during an activity. `bag_sequence` permits the same fell to be counted more than once when an athlete leaves it and returns.

The mobile SQLite database is a deliberately reduced, read-optimised mirror. It contains `fells`, `trigs`, `classifications`, `fell_classifications`, `activities`, `bags`, `pending_sync`, `exclude_sports`, and `settings`; it does not contain users, tokens, activity stream points, server timestamps, or `active` flags. Visualisations, activity lists, maps, and detail screens query this local database through `DatabaseAdapter`, rather than querying the API directly.

Server records have `updated_at` and `active` fields. The API uses them to send both updated rows and soft-deleted rows. The client physically removes the latter from SQLite. This is the central offline-sync contract: do not change a server entity's update/deactivation behaviour without considering its corresponding delta route and local SQLite mutation.

## Authentication and request boundary

1. `ClerkProvider` uses Clerk's Expo Secure Store token cache. `sign-in.tsx` starts the `oauth_custom_strava` SSO strategy using the `fellcounter` deep-link scheme.
2. `useApi` obtains the current Clerk session JWT and sends it as `Authorization: Bearer <token>` on every API request.
3. `backend/lib/authMiddleware.ts` verifies the JWT, finds the Clerk user's linked Strava account, and just-in-time creates the local user record using the numeric Strava athlete ID. The DB user is attached to `res.locals.user`.
4. Strava calls retrieve the active `custom_strava` token from Clerk on demand. No Strava token, custom session, or encryption material is persisted locally.

`mobile/hooks/useApi.ts` is the one request wrapper. It adds Clerk authorization, retries network/5xx failures with exponential backoff (bailing immediately on `4xx`, including `401` and `429`), and throws a typed `ApiError` for final errors. Use it for mobile API calls rather than `fetch` directly.

### Clerk custom Strava provider setup

In Clerk Dashboard, create a **Custom OAuth 2.0** provider named `strava`. Configure Strava's authorization, token, and user-info endpoints, with the user-info endpoint set to `https://www.strava.com/api/v3/athlete`. Map `id` as the user ID, `firstname` as first name, `lastname` as last name, and `profile` as picture. Disable required email/phone collection because Strava's athlete payload has no email field. Add the callback URL shown by Clerk to the Strava application, retain refresh-token access in Clerk, and set `CLERK_SECRET_KEY` on the backend plus `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` in the mobile environment.

`mobile/services/strava/constants.ts` currently contains a hard-coded ngrok `SERVER_URL`. Treat this as development configuration that needs changing for another environment; it is not derived from Expo configuration.

## Error handling contract

All client-server errors follow a single contract built on `ApiError` (`mobile/services/errors/apiError.ts`) with a `kind` discriminator:

| `ApiErrorKind` | HTTP Status         | Meaning / User-Facing Behaviour                                                                                         |
| -------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `offline`      | `0` (network error) | No internet connection                                                                                                  |
| `auth`         | `401`               | Clerk session expired — `useApi` shows a deduped native `Alert` advising the user to log out and back in if it persists |
| `rate_limit`   | `429`               | Rate limit reached (uses server JSON `{ error }` message)                                                               |
| `server`       | `5xx`               | Server or upstream Strava failure                                                                                       |
| `client`       | `4xx` (incl. `403`) | Request rejected / permission error (does **not** trigger the session-expired alert)                                    |
| `unknown`      | Other               | Unexpected error                                                                                                        |

### Surface rules

- **App-wide / background sync failures** (`trigger`, `pollStatus`, `sync-bounds`, paginated data loads, Strava rate limits on background updates) fail **silently** to the non-blocking `OfflineModeIndicator` banner. `OfflineModeContext` exposes `{ isOffline, reason, refresh }`, where `reason` is `"offline" | "server_down" | "rate_limited" | null`, so the banner distinguishes between no internet, server unavailability, and rate limiting.
- **Individual manual actions** (`recheck-activity`, `addBag` / `removeBag`, `resetDatabase`) surface a native `Alert` via `showAlert` / `showError` with descriptive, code-free messages. Callers skip showing an alert when `err.kind === "auth"` because `useApi` already notifies the user (with a cooldown dedupe so parallel `Promise.all` requests never spam duplicate alerts).
- **Live search** (`BagSearchBar` / `FellSelect`) debounces requests (250 ms) with cancellation, falls back to local SQLite search on any error, and displays a concise inline reason message instead of interrupting typing with an alert.

### Server error conventions

- Express rate limiters return JSON `{ error: "..." }` with `draft-8` `RateLimit` headers.
- Route handlers that call Strava (e.g., `handleRecheckActivity`) return `404` for unowned/missing activities (never `403` for ownership ambiguity), `429` for Strava rate limits, and `502` (never `401`) for Strava token/connection issues so the client never mistakes a Strava error for an expired Clerk session.
- `activeJobs` (`backend/lib/jobs/activeJobs.ts`) stores `{ status, reason?, message? }`, where `reason` is `"strava_rate_limit" | "strava_auth" | "unknown"`. `GET /strava/update-activities/status` returns those optional fields so the client maps Strava rate limits to the `rate_limited` banner without stranding the user on the loading screen. Cleanup timers verify the job object reference before deleting so a newer job is never wiped out.

## Refresh and incremental sync

The authenticated tabs mount `useUpdateActivities` via `UpdateActivitiesProvider` in `mobile/app/(app)/(tabs)/_layout.tsx`, so each app entry follows this sequence:

1. `trigger()` first replays queued local bag writes with `flushPendingSync`.
2. It `POST`s `/strava/update-activities`. The API creates an in-memory, per-Clerk-user job and returns `202`; a simultaneous request returns `409`.
3. The client polls `GET /strava/update-activities/status` every three seconds. If networking fails or the job reports `failed`, it changes to `ready` in fallback mode with the matching `offlineReason` and displays the existing SQLite data.
4. When the job reports `completed`, `updateDatabaseData()` fixes one sync window: `(lastUpdated, currentDate)`. It concurrently pages the six feeds below, then applies removals before inserts and only then saves `lastUpdated` in device storage. `updateDatabaseData()` returns a `Promise<boolean>` so manual callers (like `RecheckActivityButton`) can alert the user if the post-recheck sync fails, while `TabLayout` continues using the silent banner.

| Feed route                               | Local table            | Scope                                                               |
| ---------------------------------------- | ---------------------- | ------------------------------------------------------------------- |
| `/strava/fell-data/:page`                | `fells`                | Classified fells plus fells relevant to the signed-in user's bags   |
| `/strava/trig-data/:page`                | `trigs`                | Pillar trigs for in-scope fells (`removed_items` is currently `[]`) |
| `/strava/classification-data/:page`      | `classifications`      | Shared list metadata                                                |
| `/strava/fell-classification-data/:page` | `fell_classifications` | Shared join rows (composite cursor `fellId:classificationId`)       |
| `/strava/activity-data/:page`            | `activities`           | The signed-in user's activities                                     |
| `/strava/bag-data/:page`                 | `bags`                 | The signed-in user's bag occurrences                                |

All six routes require `currentDate` and accept an optional `lastUpdated`, return pages of at most `ROW_RETURN_LIMIT` (50) rows, and have the shape `{ items, removed_items, finished, nextCursor, nextUpdate }`. Each delta endpoint queries active and inactive rows in a **single query** ordered by its cursor key so a single `nextCursor` never skips unread rows in the other set. `mobile/services/strava/updateData.ts` continues requesting pages using `nextCursor` until `finished` is true (or `nextCursor` is `null`/unchanged). Dates cross the boundary as epoch milliseconds (with `bag_date` and `start_date` normalised in the route handlers).

The common end timestamp is important: rows changed after it belong to the next sync rather than disappearing between independently paged feeds. Preserve this pattern if the feed is extended.

## Local database and adapter design

`mobile/services/db/databaseAdapter.ts` is the client-side persistence contract. Components should consume it through `useDatabase()`; only infrastructure should know whether the implementation is SQLite or web.

`createDatabaseAdapter()` selects:

- `SQLiteAdapter` on Android/iOS. `sqlite/setup.ts` opens `Fells.db` and creates the nine tables. (Note: `setupDatabase()` currently calls `await resetDatabase()` during development; remove that call before shipping persistent local state.)
- `WebAdapter` on web. This is a stub returning sample visual data and several unimplemented methods, so web parity is not expected yet.

`SQLiteAdapter` delegates each write/read to small files under `services/db/sqlite`. Inserts use `ON CONFLICT(...) DO UPDATE` (and `ON CONFLICT(fell_id, classification_id) DO NOTHING` for `fell_classifications`) instead of `INSERT OR REPLACE`, so updates happen in place without triggering `ON DELETE CASCADE` deletes. `trigs` conflicts on `trigpointing_id` (its primary key), not `fell_id`. Large fells, trigs, classifications, join rows, activities, and bags are chunked for SQLite's variable limit.

`applyDelta` wraps all removals, inserts, and `removeOrphanedFells` in a single `withTransactionAsync` call; individual `remove*`/`insert*` helpers must not open nested transactions. `removeOrphanedFells` runs after inserts using `NOT EXISTS` (avoiding the `NOT IN` + `NULL` trap) and deletes orphaned `trigs` rows before orphaned `fells` rows.

The `visuals/` queries are local read models for the charts, activity filtering, map, and detail screens. When adding a new locally-rendered feature, first add a method to the interface, then both adapter implementations, then its SQLite query.

`pending_sync` is an outbox for user-originated bag edits (`addBag` and `removeBag`):

- `addBag()` inserts a temporary local bag with a negative ID, then posts to `/strava/update-bags`. On `SUCCESS`, it replaces the temp ID using the server's `bag_map` (`[temp_id, new_id]` entries). On `RETRY`, it enqueues an `ADD_BAG` item. On unrecoverable `ERROR`, it removes the optimistic local bag and any matching pending entry.
- `removeBag()` removes the local row immediately, then posts the deletion to `/strava/update-bags`. On `RETRY`, it records a `REMOVE_BAG` item.
- Both `addBag()` and `removeBag()` return `{ status, error }` so calling screens can show an appropriate offline-saved warning or error alert.
- `flushPendingSync()` replays queued `ADD_BAG` and `REMOVE_BAG` items before the normal refresh, awaits `updateBagId(tempId, newId)` via `for...of`, keeps items queued on `RETRY`, and clears entries on `SUCCESS` or unrecoverable `ERROR`.
- On the server, `handleUpdateBags` tracks matched new bag IDs in a `Set` when building `bag_map` so duplicate matches are never assigned.

## Server update and fell-counting pipeline

The intended server pipeline lives in `backend/strava/routes/updateActivities/`:

1. `activityInfo.ts` refreshes a user's Strava activities, incrementally after the latest activity and as a full refresh every four weeks.
2. `activityBags.ts` retrieves each unchecked activity's `latlng` and `time` streams, samples points, finds reference fells in a small geographic bounding box, and records a bag within 40 m of a summit.
3. A fell is eligible to be counted again only after the activity has moved at least 300 m from that summit. The resulting ordinal is stored as `bag_sequence`.
4. Re-analysis inserts/reactivates current bags, deactivates stale bags for the activity, and marks the activity checked.

**Current implementation status:** `backend/strava/routes/updateActivities/index.ts` orchestrates `updateActivitiesFull` and `updateActivitiesQuick` with structured failure classification (`buildFailedJob`) and reference-safe cleanup (`scheduleJobCleanup`).

Jobs are an in-memory `Map` (`backend/lib/jobs/activeJobs.ts`) and are retained for ten minutes after completion. They do not survive a server restart and are not shared between server processes.

## Data-model and sync invariants

- Postgres `bags` are unique on `(fell_id, user_id, activity_id, bag_sequence)`. The local table stores the server-generated bag ID and `manual` flag, and has no `bag_sequence` column.
- SQLite `trigs` uses `trigpointing_id` as its primary key.
- Soft deletion is represented server-side by `active: false` plus a new `updated_at`; local deletion is physical. Delta routes must fetch active and inactive rows in a single ordered query and return inactive rows in `removed_items`.
- A bag cannot be inserted before its referenced activity and fell exist locally. The mobile sync currently removes dependencies first, then inserts fells, trigs, classifications, activities, fell/classifications, and bags in that order.
- `lastUpdated` is only persisted after all six feeds and all local writes succeed. Failure falls back to old local data, so the same interval can be safely retried.
- `updated_at` is the delta cursor, not `start_date` or `bag_date`. A correction to historical data must update `updated_at` to reach devices.
- The mobile schema is created with `CREATE TABLE IF NOT EXISTS`; there is no versioned migration mechanism yet. Altering an existing local table requires a migration/reset strategy, not only changing `setup.ts`.

## Key entry points

| Need                                                            | Start here                                                                                          |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| App providers and route groups                                  | `mobile/app/_layout.tsx`                                                                            |
| Authenticated navigation and database readiness                 | `mobile/app/(app)/_layout.tsx`                                                                      |
| Automatic refresh, polling, delta application, offline fallback | `mobile/hooks/useUpdateActivities.ts`, `mobile/context/UpdateActivitiesContext.tsx`                 |
| Offline/fallback banner & context                               | `mobile/context/OfflineModeContext.tsx`, `mobile/components/OfflineModeIndicator.tsx`               |
| Shared HTTP behaviour & typed errors                            | `mobile/hooks/useApi.ts`, `mobile/services/errors/apiError.ts`                                      |
| Native alert helpers                                            | `mobile/components/utils/Alert.ts`                                                                  |
| Local persistence contract / native implementation              | `mobile/services/db/databaseAdapter.ts`, `mobile/services/db/sqliteAdapter.ts`                      |
| SQLite DDL                                                      | `mobile/services/db/sqlite/setup.ts`                                                                |
| Local analytics/detail queries                                  | `mobile/services/db/sqlite/visuals/`                                                                |
| API route registration, rate limiters, and Clerk middleware     | `backend/strava/index.ts`, `backend/lib/ratelimit/rateLimiters.ts`, `backend/lib/authMiddleware.ts` |
| Express setup, JSON/CORS, router mounting                       | `backend/server.ts`                                                                                 |
| Clerk-managed Strava token lookup                               | `backend/strava/identity/tokens.ts`                                                                 |
| Postgres schema                                                 | `backend/db/schema/`                                                                                |
| Incremental query semantics                                     | `backend/db/operations/*/select*.ts`                                                                |
| Strava activity and stream analysis                             | `backend/strava/routes/updateActivities/`                                                           |
| Seed/import data                                                | `backend/db/seed/` and `backend/db/seed/data/UKHills.csv`                                           |

## Local development

The projects are independent npm workspaces, each with its own lockfile and `node_modules` directory.

```powershell
cd backend
npm install
npm run db:migrate
npm run dev
```

```powershell
cd mobile
npm install
npm start
```

The backend validates its environment at startup. Its `.env` needs `DATABASE_URL`, `CLERK_SECRET_KEY`, and `SEED_DB_FILE_NAME`. The old Strava client credentials, encryption key, callback URL, and custom-session settings are no longer used.

Set `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` in `mobile/.env`. For a device build, update the mobile `SERVER_URL` to the reachable backend/tunnel URL. `npm run dev` starts the server and an ngrok tunnel together; its generated tunnel URL will not automatically update the hard-coded mobile URL.

Useful commands:

```powershell
cd mobile; npm run lint
cd backend; npx tsc --noEmit
cd backend; npm run db:seed
cd backend; npm run db:update
```

There is no automated test suite configured yet (`backend`'s `test` script is a placeholder). Before changing sync code, manually exercise OAuth, an online first sync, a repeat delta sync, an offline app launch, and an offline bag addition/deletion followed by reconnection.

## Change guide for agents

- For a new synced entity, make the server schema/operation update `updated_at`, add an authenticated paged delta route (single combined active/inactive query ordered by cursor key), add the SQLite table/migration and adapter methods using `ON CONFLICT(...) DO UPDATE` without nested transactions, fetch it in `useUpdateActivities`, and consume it only through the adapter.
- For an API contract change, update both the backend route and the matching types/callers in `mobile/services/strava/`. Field names intentionally follow database-style snake case across this boundary.
- For error handling on new requests, classify via `ApiError.kind` rather than inspecting raw status codes. Use the `OfflineModeIndicator` banner for app-wide background sync issues, `showAlert` / `showError` (skipping `auth` to avoid double-alerting) for manual actions, and inline fallbacks for live search.
- For a new chart or local screen, prefer a narrow query in `mobile/services/db/sqlite/visuals/` over re-implementing joins in a component.
- For authentication changes, preserve the Clerk deep-link redirect, Secure Store token cache, and bearer-token middleware as one flow.
- Do not expose Strava tokens to the client. Clerk manages refresh tokens; `backend/strava/identity/tokens.ts` only retrieves the current access token server-side.
- Treat the shared reference tables as globally scoped and activities/bags as user scoped. Forgetting the user filter in a data route is a privacy bug.
